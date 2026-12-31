import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { type ExcalidrawFile } from "../scene/excalidrawFile.js"
import { excalidrawDrawingFileCollect } from "./excalidrawDrawingFileCollect.js"
import { excalidrawDrawingGet } from "./excalidrawDrawingGet.js"
import { type ExcalidrawDrawing } from "./excalidrawDrawingSchema.js"

export type ExcalidrawDrawingExportData = {
  readonly file: ExcalidrawFile
  readonly drawing: ExcalidrawDrawing
  readonly warnings: string[]
}

export async function excalidrawDrawingExport(
  context: ExcalidrawClientContext,
  id: string,
  options: { readonly includeDeleted?: boolean } = {},
): Promise<ExcalidrawResult<ExcalidrawDrawingExportData>> {
  const current = await excalidrawDrawingGet(context, id)
  if (!current.success) return current
  const drawing = current.data
  const elements = options.includeDeleted ? drawing.elements : drawing.elements.filter((element) => !element.isDeleted)

  const collected = await excalidrawDrawingFileCollect(context, "excalidrawDrawingExport", drawing, elements)
  if (!collected.success) return collected
  const { files, warnings, refused } = collected.data

  const { collaborators, ...appState } = drawing.appState
  return createResult({
    file: { type: "excalidraw", version: 2, source: context.baseUrl, elements, appState, files },
    drawing,
    // One foreign reference must not block saving a drawing.
    warnings: [...warnings, ...refused.map((error) => `${error.errorMessage}. It is missing from the export`)],
  })
}
