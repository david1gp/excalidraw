import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"

export function excalidrawCollectionNameCheck(op: string, name: string): ExcalidrawResult<string> {
  const length = name.trim().length
  if (length < 1 || length > 100) {
    return excalidrawErrorCreate(op, "validation", "The collection name must be 1 to 100 characters long")
  }
  return createResult(name)
}
