import { lstat } from "node:fs/promises"
import { resolve } from "node:path"
import { createResult, createResultError, type PromiseResult } from "#result"

// Returns the absolute path, before anything is downloaded for it.
export async function excalidrawCliOutputCheck(path: string, overwrite: boolean): PromiseResult<string> {
  const op = "excalidrawCliOutputCheck"
  const absolute = resolve(path)
  const existing = await lstat(absolute).catch(() => undefined)
  if (existing?.isDirectory()) return createResultError(op, `${absolute} is a directory`)
  if (existing !== undefined && !overwrite) {
    return createResultError(op, `${absolute} already exists, pass --overwrite to replace it`)
  }
  return createResult(absolute)
}
