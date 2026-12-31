import * as v from "valibot"
import { excalidrawStoredElementSchema } from "../element/excalidrawStoredElementSchema.js"
import { excalidrawDrawingSummarySchema } from "./excalidrawDrawingSummarySchema.js"

export const excalidrawDrawingSchema = v.looseObject({
  ...excalidrawDrawingSummarySchema.entries,
  accessLevel: v.optional(v.string()),
  preview: v.optional(v.nullable(v.string())),
  elements: v.array(excalidrawStoredElementSchema),
  appState: v.record(v.string(), v.unknown()),
  files: v.nullish(v.record(v.string(), v.looseObject({ dataURL: v.optional(v.string()) })), {}),
})

export type ExcalidrawDrawing = v.InferOutput<typeof excalidrawDrawingSchema>
