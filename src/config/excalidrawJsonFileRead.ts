import { open } from "node:fs/promises"
import * as v from "valibot"
import { createResult, createResultError, type PromiseResult } from "#result"

// A missing file is not an error. Errors never repeat file content, it may hold a key.
export async function excalidrawJsonFileRead<T>(
  filePath: string,
  schema: v.GenericSchema<unknown, T>,
  options: { readonly private?: boolean; readonly platform?: NodeJS.Platform } = {},
): PromiseResult<T | undefined> {
  const op = "excalidrawJsonFileRead"

  let text: string
  try {
    const handle = await open(filePath, "r")
    try {
      // Windows does not report group and others permissions.
      const checkMode = options.private && (options.platform ?? process.platform) !== "win32"
      if (checkMode && ((await handle.stat()).mode & 0o077) !== 0) {
        return createResultError(op, `${filePath} is accessible by group or others, run: chmod 600 on it`)
      }
      text = await handle.readFile("utf8")
    } finally {
      await handle.close()
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return createResult(undefined)
    return createResultError(op, `Unable to read ${filePath}`)
  }

  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return createResultError(op, `${filePath} contains invalid JSON`)
  }

  const parsed = v.safeParse(schema, value)
  if (!parsed.success) return createResultError(op, `${filePath} has invalid content`)
  return createResult(parsed.output)
}
