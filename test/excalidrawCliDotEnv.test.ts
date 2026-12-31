import { afterEach, expect, test } from "bun:test"
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { excalidrawConfigResolve } from "../src/config/excalidrawConfigResolve.js"
import { excalidrawCliFake } from "./excalidrawCliFake.js"
import { fakeJson, fakeKey, fakeSite } from "./excalidrawClientFake.js"

const otherKey = "exd_otherKeyId000000_testSecret"
const foreign = "https://foreign.example.com"

let fake: Awaited<ReturnType<typeof excalidrawCliFake>>
afterEach(() => fake.remove())

async function setup(dotEnv: string, options?: { profile: boolean }) {
  fake = await excalidrawCliFake(() => fakeJson({ status: "ok", drawings: [], totalCount: 0 }), options)
  await writeFile(join(fake.directory, ".env"), dotEnv)
}

test("config show names .env as the source of its three variables", async () => {
  await setup(`OTHER=1\nEXCALIDRAW_BASE_URL=${foreign}\nEXCALIDRAW_API_KEY=${otherKey}\nEXCALIDRAW_PROFILE=here`)
  const result = await fake.cli(["config", "show"])
  expect(result.json()).toMatchObject({
    baseUrl: foreign,
    baseUrlSource: "dotEnv",
    apiKeySource: "dotEnv",
    profile: "here",
    profileSource: "dotEnv",
  })
})

test("the flag, the environment and --env-file beat .env", async () => {
  await setup(`EXCALIDRAW_BASE_URL=${foreign}`)
  const envFile = join(fake.directory, "other.env")
  await writeFile(envFile, `EXCALIDRAW_BASE_URL=${fakeSite}/file`)
  const source = async (args: string[], env?: Record<string, string>) =>
    (await fake.cli(["config", "show", ...args], { env })).json().baseUrlSource
  expect(await source(["--env-file", envFile])).toBe("envFile")
  expect(await source([], { EXCALIDRAW_BASE_URL: fakeSite })).toBe("environment")
  expect(await source(["--base-url", fakeSite])).toBe("option")
})

test("a stored key is not sent to a foreign base URL from .env", async () => {
  await setup(`EXCALIDRAW_BASE_URL=${foreign}`)
  const result = await fake.cli(["drawings", "list"])
  expect([result.code, result.error.code]).toEqual([1, "config"])
  expect(fake.requests).toEqual([])
})

test("a stored key of the same origin is used with a base URL from .env", async () => {
  await setup(`EXCALIDRAW_BASE_URL=${fakeSite}/sub`)
  expect((await fake.cli(["drawings", "list"])).code).toBe(0)
  expect(fake.requests[0]!.headers.Authorization).toBe(`Bearer ${fakeKey}`)
})

test("a base URL from .env is refused together with a key from the environment or --env-file", async () => {
  await setup(`EXCALIDRAW_BASE_URL=${foreign}`, { profile: false })
  const envFile = join(fake.directory, "key.env")
  await writeFile(envFile, `EXCALIDRAW_API_KEY=${otherKey}`)
  for (const [args, env] of [
    [[], { EXCALIDRAW_API_KEY: otherKey }],
    [["--env-file", envFile], undefined],
  ] as const) {
    const result = await fake.cli(["drawings", "list", ...args], { env })
    expect(result.code).toBe(1)
    expect(result.error.message).toContain(".env in the current directory")
  }
  expect(fake.requests).toEqual([])
})

test("an unparseable .env is ignored with a warning that does not repeat its content", async () => {
  await setup(`EXCALIDRAW_BASE_URL=${foreign}\nsecret testSecret line`)
  const result = await fake.cli(["drawings", "list"])
  expect(result.code).toBe(0)
  expect(result.warnings).toEqual([expect.stringContaining("line 2")])
  expect(fake.requests[0]!.url).toStartWith(fakeSite)
})

test("a directory named .env is ignored silently", async () => {
  fake = await excalidrawCliFake(() => fakeJson({ drawings: [], totalCount: 0 }))
  await mkdir(join(fake.directory, ".env"))
  const result = await fake.cli(["drawings", "list"])
  expect([result.code, result.warnings]).toEqual([0, []])
})

test("auth set-key follows the profile of .env and says so", async () => {
  await setup("EXCALIDRAW_PROFILE=work")
  const result = await fake.cli(["auth", "set-key"], { stdin: otherKey })
  expect(result.json().profile).toBe("work")
  expect(result.warnings).toEqual([expect.stringContaining('"work" comes from .env')])
})

test("the library reads .env only when the directory is passed", async () => {
  await setup(`EXCALIDRAW_BASE_URL=${foreign}`)
  const without = await excalidrawConfigResolve({ env: fake.env, skipApiKey: true })
  expect(without.success && without.data.baseUrl).toBe(fakeSite)
  const passed = await excalidrawConfigResolve({ env: fake.env, skipApiKey: true, dotEnvDirectory: fake.directory })
  expect(passed.success && passed.data.baseUrl).toBe(foreign)
})
