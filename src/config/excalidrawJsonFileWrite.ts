import { randomBytes } from "node:crypto"
import { chmod, mkdir, rename, unlink, writeFile } from "node:fs/promises"
import { dirname } from "node:path"
import { createResult, createResultError, type PromiseResult } from "#result"

// Atomic and private: mode 0600 in a 0700 directory, via temp file and rename.
export async function excalidrawJsonFileWrite(filePath: string, value: unknown): PromiseResult<void> {
  const op = "excalidrawJsonFileWrite"
  const directory = dirname(filePath)
  let temporaryPath: string | undefined
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 })
    await chmod(directory, 0o700)
    temporaryPath = `${filePath}.${randomBytes(12).toString("hex")}.tmp`
    await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, { flag: "wx", mode: 0o600 })
    await chmod(temporaryPath, 0o600)
    await rename(temporaryPath, filePath)
    temporaryPath = undefined
    return createResult(undefined)
  } catch {
    return createResultError(op, `Unable to write ${filePath}`)
  } finally {
    if (temporaryPath !== undefined) await unlink(temporaryPath).catch(() => undefined)
  }
}
