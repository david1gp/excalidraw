import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { PassThrough, Readable } from "node:stream"
import { expect } from "bun:test"
import { excalidrawCliRun } from "../src/cli/excalidrawCliRun.js"
import { excalidrawApiKeyStore } from "../src/config/excalidrawApiKeyStore.js"
import { excalidrawProfileSet } from "../src/config/excalidrawProfileSet.js"
import { type FakeRequest, fakeKey, fakeSite } from "./excalidrawClientFake.js"

export type CliRunOptions = {
  // Text on a pipe.
  readonly stdin?: string
  // Keystrokes on a terminal.
  readonly keys?: string[]
  readonly stdoutIsTerminal?: boolean
  readonly env?: Record<string, string>
}

// The application in process: temp home directory, injected environment and a recording fetch.
export async function excalidrawCliFake(
  answer: (request: FakeRequest, index: number) => Response | Promise<Response> = () =>
    new Response("", { status: 500 }),
  setup: { readonly profile?: boolean } = { profile: true },
) {
  const directory = await mkdtemp(join(tmpdir(), "excalidraw-cli-"))
  const env = { HOME: directory, XDG_CONFIG_HOME: join(directory, "xdg") }
  if (setup.profile !== false) {
    await excalidrawProfileSet({ profile: "work", baseUrl: fakeSite, env })
    await excalidrawApiKeyStore({ profile: "work", apiKey: fakeKey, env })
  }
  const requests: FakeRequest[] = []

  async function cli(args: string[], options: CliRunOptions = {}) {
    let stdout = ""
    let stderr = ""
    const bytes: Uint8Array[] = []
    const rawModes: boolean[] = []
    let stdin: any = Readable.from(options.stdin === undefined ? [] : [Buffer.from(options.stdin)])
    if (options.keys) {
      const terminal = Object.assign(new PassThrough(), {
        isTTY: true,
        setRawMode: (mode: boolean) => {
          rawModes.push(mode)
          // Keys arrive only after echo is off.
          if (mode) setImmediate(() => options.keys!.forEach((key) => terminal.write(key)))
        },
      })
      stdin = terminal
    }
    const process = {
      stdout: { write: (text: string) => void (stdout += text) },
      stderr: { write: (text: string) => void (stderr += text) },
      exitCode: undefined as number | string | null | undefined,
    }
    await excalidrawCliRun(args, {
      process,
      env: { ...env, ...options.env },
      cwd: directory,
      stdin,
      stdoutIsTerminal: options.stdoutIsTerminal ?? false,
      stdoutWriteBytes: (chunk) => void bytes.push(chunk),
      fetch: async (url, init) => {
        const parsed = new URL(url)
        const request: FakeRequest = {
          method: init.method ?? "GET",
          url,
          path: parsed.pathname,
          query: Object.fromEntries(parsed.searchParams),
          headers: init.headers as Record<string, string>,
          body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
        }
        requests.push(request)
        return answer(request, requests.length - 1)
      },
    })

    // No output may ever contain the key.
    expect(stdout + stderr).not.toContain("testSecret")
    const code = Number(process.exitCode ?? 0)
    // Every line on stderr is JSON, apart from the prompt of a terminal.
    const lines = stderr
      .split("\n")
      .filter((line) => line.startsWith("{"))
      .map((line) => JSON.parse(line))
    return {
      code,
      stdout,
      stderr,
      bytes,
      rawModes,
      // stdout holds nothing but one JSON value.
      json: () => JSON.parse(stdout),
      error: lines.find((line) => line.error)?.error,
      warnings: lines.flatMap((line) => (line.warning ? [line.warning as string] : [])),
    }
  }

  return { cli, requests, env, directory, remove: () => rm(directory, { recursive: true, force: true }) }
}
