import { createResult } from "#result"
import { excalidrawElementComplete } from "../element/excalidrawElementComplete.js"
import { excalidrawElementIndexAssign } from "../element/excalidrawElementIndexAssign.js"
import { type ExcalidrawElementInput } from "../element/excalidrawElementInputSchema.js"
import { excalidrawElementLinkWarnings } from "../element/excalidrawElementLinkWarnings.js"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawAppStateClean } from "./excalidrawAppStateClean.js"
import { excalidrawSceneFilesInline } from "./excalidrawSceneFilesInline.js"
import { excalidrawSceneParse } from "./excalidrawSceneParse.js"

// Turns scene input into the fields of a create or replace request.
export async function excalidrawScenePrepare(
  context: ExcalidrawClientContext,
  op: string,
  input: unknown,
  drawingId?: string,
): Promise<
  // `inputs` are the elements as given, with ids, for comparing them with stored ones.
  ExcalidrawResult<{ body: Record<string, unknown>; inputs: ExcalidrawElementInput[]; warnings: string[] }>
> {
  const scene = excalidrawSceneParse(op, input)
  if (!scene.success) return scene
  const { elements, appState, files } = scene.data
  const untyped = elements.findIndex((element) => !element.type)
  if (untyped !== -1) {
    return excalidrawErrorCreate(op, "validation", `Invalid scene. elements.${untyped} has no type`)
  }
  const inlined = files == null ? undefined : await excalidrawSceneFilesInline(context, op, files, drawingId)
  if (inlined !== undefined && !inlined.success) return inlined
  const cleaned = appState == null ? undefined : excalidrawAppStateClean(appState)

  const inputs = elements.map((element) => ({ ...element, id: element.id ?? crypto.randomUUID() }))

  return createResult({
    inputs,
    body: {
      elements: excalidrawElementIndexAssign(inputs.map(excalidrawElementComplete)),
      ...(cleaned === undefined ? {} : { appState: cleaned.appState }),
      ...(inlined === undefined ? {} : { files: inlined.data }),
    },
    warnings: [...excalidrawElementLinkWarnings(elements), ...(cleaned?.warnings ?? [])],
  })
}
