import { createResult } from "#result"
import { type ExcalidrawDrawingSummary } from "../drawing/excalidrawDrawingSummarySchema.js"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawElementChange } from "./excalidrawElementChange.js"
import { excalidrawElementTombstone } from "./excalidrawElementTombstone.js"

// Keeps removed elements as tombstones (isDeleted), so that open editors drop them too.
// Bound texts of a removed element go with it.
export async function excalidrawElementRemove(
  context: ExcalidrawClientContext,
  drawingId: string,
  elementIds: readonly string[],
): Promise<ExcalidrawResult<{ drawing: ExcalidrawDrawingSummary; elementIds: string[]; boundTextIds: string[] }>> {
  const op = "excalidrawElementRemove"
  const checked = excalidrawIdCheck(op, "drawing", drawingId)
  if (!checked.success) return checked
  const wanted = new Set(elementIds)
  if (wanted.size === 0) return excalidrawErrorCreate(op, "validation", "No element ids to remove")

  let boundTextIds: string[] = []
  const drawing = await excalidrawElementChange(context, op, drawingId, (elements, attempt) => {
    const live = new Set(elements.filter((element) => !element.isDeleted).map((element) => element.id))
    // On a retry, a missing element was removed by the other save, which is what was wanted.
    const unknown = [...wanted].filter((id) => !live.has(id))
    if (attempt === 0 && unknown.length > 0) {
      const names = unknown.map((id) => `"${id}"`).join(", ")
      return excalidrawErrorCreate(op, "notFound", `Unknown element id: ${names}`)
    }
    const removed = excalidrawElementTombstone(elements, wanted)
    boundTextIds = removed.boundTextIds
    return createResult(removed.changed ? removed.elements : undefined)
  })
  if (!drawing.success) return drawing
  return createResult({ drawing: drawing.data, elementIds: [...wanted], boundTextIds })
}
