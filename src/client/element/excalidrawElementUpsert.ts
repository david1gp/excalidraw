import { createResult } from "#result"
import { type ExcalidrawDrawingSummary } from "../drawing/excalidrawDrawingSummarySchema.js"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawSceneFilesInline } from "../scene/excalidrawSceneFilesInline.js"
import { excalidrawSceneParse } from "../scene/excalidrawSceneParse.js"
import { excalidrawElementChange } from "./excalidrawElementChange.js"
import { excalidrawElementComplete } from "./excalidrawElementComplete.js"
import { excalidrawElementIndexAssign } from "./excalidrawElementIndexAssign.js"
import { excalidrawElementLinkWarnings } from "./excalidrawElementLinkWarnings.js"
import { excalidrawElementMerge } from "./excalidrawElementMerge.js"

export type ExcalidrawElementUpsertData = {
  readonly drawing: ExcalidrawDrawingSummary
  // Ids of the written elements, including generated ones.
  readonly elementIds: string[]
  readonly warnings: string[]
}

// Takes the elements and files of the scene input; its appState is ignored.
export async function excalidrawElementUpsert(
  context: ExcalidrawClientContext,
  drawingId: string,
  input: unknown,
): Promise<ExcalidrawResult<ExcalidrawElementUpsertData>> {
  const op = "excalidrawElementUpsert"
  const checked = excalidrawIdCheck(op, "drawing", drawingId)
  if (!checked.success) return checked
  const scene = excalidrawSceneParse(op, input)
  if (!scene.success) return scene
  if (scene.data.elements.length === 0) return excalidrawErrorCreate(op, "validation", "No elements to upsert")

  // Ids are fixed before the first attempt so that a retry writes the same elements.
  const inputs = scene.data.elements.map((element) => ({ ...element, id: element.id ?? crypto.randomUUID() }))
  const { files } = scene.data
  const inlined = files == null ? undefined : await excalidrawSceneFilesInline(context, op, files, drawingId)
  if (inlined !== undefined && !inlined.success) return inlined

  const drawing = await excalidrawElementChange(
    context,
    op,
    drawingId,
    (elements) => {
      const byId = new Map(elements.map((element) => [element.id, element]))
      for (const element of inputs) {
        const existing = byId.get(element.id)
        if (!existing && !element.type) {
          return excalidrawErrorCreate(op, "validation", `The new element "${element.id}" has no type`)
        }
        byId.set(element.id, existing ? excalidrawElementMerge(existing, element) : excalidrawElementComplete(element))
      }
      // A Map keeps the old order and appends new elements.
      return createResult(excalidrawElementIndexAssign([...byId.values()]))
    },
    inlined?.data,
  )
  if (!drawing.success) return drawing
  return createResult({
    drawing: drawing.data,
    elementIds: inputs.map((element) => element.id),
    warnings: excalidrawElementLinkWarnings(inputs),
  })
}
