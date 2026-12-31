import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { type ExcalidrawDrawingSummary, excalidrawDrawingSummarySchema } from "./excalidrawDrawingSummarySchema.js"

// The one PUT on a drawing. Scene writes drop the thumbnail so that the dashboard draws a new one.
export function excalidrawDrawingPut(
  context: ExcalidrawClientContext,
  op: string,
  id: string,
  body: Record<string, unknown>,
): Promise<ExcalidrawResult<ExcalidrawDrawingSummary>> {
  const isSceneWrite = body.elements !== undefined || body.appState !== undefined || body.files !== undefined
  return excalidrawRequestJson(
    context,
    {
      op,
      method: "PUT",
      path: `/drawings/${id}`,
      headers: { Prefer: "return=minimal" },
      body: isSceneWrite ? { ...body, preview: null } : body,
    },
    excalidrawDrawingSummarySchema,
  )
}
