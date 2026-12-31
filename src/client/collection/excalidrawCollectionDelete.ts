import * as v from "valibot"
import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"

// The server moves the collection's drawings to unfiled.
export async function excalidrawCollectionDelete(
  context: ExcalidrawClientContext,
  id: string,
): Promise<ExcalidrawResult<{ id: string }>> {
  const op = "excalidrawCollectionDelete"
  const checked = excalidrawIdCheck(op, "collection", id)
  if (!checked.success) return checked
  const result = await excalidrawRequestJson(
    context,
    { op, method: "DELETE", path: `/collections/${id}` },
    v.looseObject({}),
  )
  if (!result.success) return result
  return createResult({ id })
}
