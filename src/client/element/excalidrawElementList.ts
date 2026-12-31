import { createResult } from "#result"
import { excalidrawDrawingGet } from "../drawing/excalidrawDrawingGet.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

export async function excalidrawElementList(
  context: ExcalidrawClientContext,
  drawingId: string,
  options: { readonly includeDeleted?: boolean } = {},
): Promise<ExcalidrawResult<{ version: number; elements: ExcalidrawStoredElement[] }>> {
  const drawing = await excalidrawDrawingGet(context, drawingId)
  if (!drawing.success) return drawing
  const { version, elements } = drawing.data
  return createResult({
    version,
    elements: options.includeDeleted ? elements : elements.filter((element) => !element.isDeleted),
  })
}
