import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawDrawingGet } from "./excalidrawDrawingGet.js"
import { excalidrawDrawingPut } from "./excalidrawDrawingPut.js"
import { type ExcalidrawDrawingSummary } from "./excalidrawDrawingSummarySchema.js"

// Takes a drawing out of the trash, by default to unfiled.
export async function excalidrawDrawingRestore(
  context: ExcalidrawClientContext,
  id: string,
  options: { readonly collectionId?: string | null } = {},
): Promise<ExcalidrawResult<ExcalidrawDrawingSummary>> {
  const op = "excalidrawDrawingRestore"
  const collectionId = options.collectionId === "unfiled" ? null : (options.collectionId ?? null)
  if (collectionId === "trash") {
    return excalidrawErrorCreate(op, "validation", "A drawing cannot be restored into the trash")
  }
  const current = await excalidrawDrawingGet(context, id)
  if (!current.success) return current
  if (current.data.collectionId !== "trash") {
    return excalidrawErrorCreate(op, "validation", "The drawing is not in the trash")
  }
  return excalidrawDrawingPut(context, op, id, { collectionId })
}
