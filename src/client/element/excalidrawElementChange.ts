import { createResult } from "#result"
import { excalidrawDrawingGet } from "../drawing/excalidrawDrawingGet.js"
import { excalidrawDrawingPut } from "../drawing/excalidrawDrawingPut.js"
import { type ExcalidrawDrawingSummary } from "../drawing/excalidrawDrawingSummarySchema.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

export async function excalidrawElementChange(
  context: ExcalidrawClientContext,
  op: string,
  drawingId: string,
  change: (
    elements: ExcalidrawStoredElement[],
    attempt: number,
  ) => ExcalidrawResult<ExcalidrawStoredElement[] | undefined>,
  files?: Record<string, unknown>,
): Promise<ExcalidrawResult<ExcalidrawDrawingSummary>> {
  const maxRetries = 3
  for (let attempt = 0; ; attempt++) {
    const current = await excalidrawDrawingGet(context, drawingId)
    if (!current.success) return current
    const elements = change(current.data.elements, attempt)
    if (!elements.success) return elements
    if (elements.data === undefined) {
      const { elements: _, appState, files: stored, preview, ...drawing } = current.data
      return createResult(drawing)
    }
    const written = await excalidrawDrawingPut(context, op, drawingId, {
      elements: elements.data,
      ...(files === undefined ? {} : { files }),
      version: current.data.version,
    })
    if (written.success || written.code !== "conflict" || attempt >= maxRetries) return written
  }
}
