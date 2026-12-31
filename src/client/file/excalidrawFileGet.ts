import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { type ExcalidrawFileContent, excalidrawFileDownload } from "./excalidrawFileDownload.js"

export async function excalidrawFileGet(
  context: ExcalidrawClientContext,
  drawingId: string,
  fileId: string,
): Promise<ExcalidrawResult<ExcalidrawFileContent>> {
  const op = "excalidrawFileGet"
  const drawing = excalidrawIdCheck(op, "drawing", drawingId)
  if (!drawing.success) return drawing
  const file = excalidrawIdCheck(op, "file", fileId)
  if (!file.success) return file
  return excalidrawFileDownload(context, op, { url: `${context.baseUrl}/api/files/${drawingId}/${fileId}`, own: true })
}
