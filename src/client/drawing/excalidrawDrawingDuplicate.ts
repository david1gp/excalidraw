import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawDrawingCreate } from "./excalidrawDrawingCreate.js"
import { excalidrawDrawingFileCollect } from "./excalidrawDrawingFileCollect.js"
import { excalidrawDrawingGet } from "./excalidrawDrawingGet.js"
import { type ExcalidrawDrawingSummary } from "./excalidrawDrawingSummarySchema.js"

export type ExcalidrawDrawingDuplicateOptions = {
  readonly name?: string
  // Default: the collection of the original, or unfiled if the original is in the trash.
  readonly collectionId?: string | null
}

// Copies on the client side, with the image bytes, so that the copy owns its files.
export async function excalidrawDrawingDuplicate(
  context: ExcalidrawClientContext,
  id: string,
  options: ExcalidrawDrawingDuplicateOptions = {},
): Promise<ExcalidrawResult<{ drawing: ExcalidrawDrawingSummary; warnings: string[] }>> {
  const current = await excalidrawDrawingGet(context, id)
  if (!current.success) return current
  const drawing = current.data
  const elements = drawing.elements.filter((element) => !element.isDeleted)
  const collected = await excalidrawDrawingFileCollect(context, "excalidrawDrawingDuplicate", drawing, elements)
  if (!collected.success) return collected
  const { files, warnings, refused } = collected.data
  // A copy without the image would look complete and is not.
  if (refused[0]) return refused[0]

  const { collaborators, ...appState } = drawing.appState
  const originalCollectionId = drawing.collectionId === "trash" ? null : drawing.collectionId
  const created = await excalidrawDrawingCreate(context, {
    name: options.name ?? `${drawing.name.slice(0, 248)} (Copy)`,
    collectionId: options.collectionId === undefined ? originalCollectionId : options.collectionId,
    scene: { elements, appState, files },
  })
  if (!created.success) return created
  return createResult({ drawing: created.data.drawing, warnings: [...warnings, ...created.data.warnings] })
}
