import { randomBytes } from "node:crypto"
import { link, lstat, realpath, rename, stat, unlink, writeFile } from "node:fs/promises"
import { createResult, createResultError, type PromiseResult } from "#result"

// Atomic: a temp file next to the target, then linked (never replaces) or renamed over it.
// Overwriting a symlink to a regular file writes that file and keeps the link.
export async function excalidrawCliOutputWrite(
  path: string,
  content: string | Uint8Array,
  overwrite: boolean,
): PromiseResult<void> {
  const op = "excalidrawCliOutputWrite"
  let temporaryPath: string | undefined
  try {
    let target = path
    if (overwrite) {
      const existing = await lstat(path).catch((error: unknown) => {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined
        throw error
      })
      if (existing !== undefined) {
        const followed = await stat(path).catch(() => undefined)
        if (!followed?.isFile()) return createResultError(op, `${path} is not a regular file, it is not replaced`)
        if (existing.isSymbolicLink()) target = await realpath(path)
      }
    }
    temporaryPath = `${target}.${randomBytes(12).toString("hex")}.tmp`
    await writeFile(temporaryPath, content, { flag: "wx" })
    if (overwrite) await rename(temporaryPath, target)
    else await link(temporaryPath, target)
    return createResult(undefined)
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      return createResultError(op, `${path} already exists, pass --overwrite to replace it`)
    }
    return createResultError(op, `Unable to write ${path}`)
  } finally {
    if (temporaryPath !== undefined) await unlink(temporaryPath).catch(() => undefined)
  }
}
