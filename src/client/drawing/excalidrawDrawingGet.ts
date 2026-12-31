import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { type ExcalidrawDrawing, excalidrawDrawingSchema } from "./excalidrawDrawingSchema.js"

// Returns the stored drawing, including removed elements (isDeleted) and file references.
export async function excalidrawDrawingGet(
  context: ExcalidrawClientContext,
  id: string,
  options: { readonly includePreview?: boolean } = {},
): Promise<ExcalidrawResult<ExcalidrawDrawing>> {
  const op = "excalidrawDrawingGet"
  const checked = excalidrawIdCheck(op, "drawing", id)
  if (!checked.success) return checked
  return excalidrawRequestJson(
    context,
    {
      op,
      method: "GET",
      path: `/drawings/${id}`,
      query: { omitPreview: options.includePreview ? undefined : 1 },
    },
    excalidrawDrawingSchema,
  )
}
