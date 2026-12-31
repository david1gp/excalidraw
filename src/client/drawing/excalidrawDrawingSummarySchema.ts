import * as v from "valibot"

export const excalidrawDrawingSummarySchema = v.looseObject({
  id: v.string(),
  name: v.string(),
  collectionId: v.nullable(v.string()),
  version: v.number(),
  createdAt: v.string(),
  updatedAt: v.string(),
})

export type ExcalidrawDrawingSummary = v.InferOutput<typeof excalidrawDrawingSummarySchema>
