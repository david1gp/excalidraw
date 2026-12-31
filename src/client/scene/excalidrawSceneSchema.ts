import * as v from "valibot"
import { excalidrawElementInputSchema } from "../element/excalidrawElementInputSchema.js"

// A .excalidraw file or a bare { elements, appState, files }.
export const excalidrawSceneSchema = v.looseObject({
  type: v.optional(v.literal("excalidraw")),
  elements: v.array(excalidrawElementInputSchema),
  appState: v.nullish(v.record(v.string(), v.unknown())),
  files: v.nullish(
    v.record(
      v.pipe(v.string(), v.regex(/^[\w-]{1,200}$/)),
      v.looseObject({ dataURL: v.string(), mimeType: v.optional(v.string()) }),
    ),
  ),
})

export type ExcalidrawScene = v.InferOutput<typeof excalidrawSceneSchema>
