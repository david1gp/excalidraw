import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"

export function excalidrawDrawingNameCheck(op: string, name: string): ExcalidrawResult<string> {
  const length = name.trim().length
  if (length < 1 || length > 255) {
    return excalidrawErrorCreate(op, "validation", "The drawing name must be 1 to 255 characters long")
  }
  return createResult(name)
}
