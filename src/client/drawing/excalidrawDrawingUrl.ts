import { createResult } from "#result"
import { excalidrawBaseUrlNormalize } from "../../config/excalidrawBaseUrlNormalize.js"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"

// The address of a drawing in the ExcaliDash web UI. `baseUrl` is the site URL, with or without "/api".
export function excalidrawDrawingUrl(baseUrl: string, drawingId: string): ExcalidrawResult<string> {
  const op = "excalidrawDrawingUrl"
  const site = excalidrawBaseUrlNormalize(baseUrl)
  if (!site.success) return excalidrawErrorCreate(op, "validation", site.errorMessage)
  const id = excalidrawIdCheck(op, "drawing", drawingId)
  if (!id.success) return id
  return createResult(`${site.data}/editor/${id.data}`)
}
