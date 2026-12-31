import * as v from "valibot"
import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { excalidrawDrawingPut } from "./excalidrawDrawingPut.js"

// Moves the drawing to the trash. Only `permanent` deletes it for good.
export async function excalidrawDrawingDelete(
  context: ExcalidrawClientContext,
  id: string,
  options: { readonly permanent?: boolean } = {},
): Promise<ExcalidrawResult<{ id: string; permanent: boolean }>> {
  const op = "excalidrawDrawingDelete"
  const checked = excalidrawIdCheck(op, "drawing", id)
  if (!checked.success) return checked
  const permanent = options.permanent === true
  const result = permanent
    ? await excalidrawRequestJson(context, { op, method: "DELETE", path: `/drawings/${id}` }, v.looseObject({}))
    : await excalidrawDrawingPut(context, op, id, { collectionId: "trash" })
  if (!result.success) return result
  return createResult({ id, permanent })
}
