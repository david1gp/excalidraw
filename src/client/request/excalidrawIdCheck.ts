import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"

// Ids end up in URL paths, so anything that could change the path is refused.
export function excalidrawIdCheck(op: string, label: string, id: string): ExcalidrawResult<string> {
  if (!/^[\w-]{1,200}$/.test(id)) return excalidrawErrorCreate(op, "validation", `Invalid ${label} id`)
  return createResult(id)
}
