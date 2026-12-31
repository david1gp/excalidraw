import { readFile, stat } from "node:fs/promises"
import { join } from "node:path"
import { createResult, createResultError, type PromiseResult } from "#result"
import { excalidrawEnvFileParse } from "./excalidrawEnvFileParse.js"

// The variables of the `.env` file in a directory, empty without one. The file belongs to whatever project the
// directory holds, so callers warn about a failure and go on without it.
export async function excalidrawDotEnvRead(directory: string): PromiseResult<Record<string, string>> {
  const op = "excalidrawDotEnvRead"
  const path = join(directory, ".env")
  let text: string
  try {
    // A directory of that name is often a Python environment, and reading a pipe would hang.
    if (!(await stat(path)).isFile()) return createResult({})
    text = await readFile(path, "utf8")
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return createResult({})
    return createResultError(op, `Ignoring ${path}: unable to read it`)
  }
  const parsed = excalidrawEnvFileParse(text)
  if (!parsed.success) return createResultError(op, `Ignoring ${path}: ${parsed.errorMessage}`)
  return parsed
}
