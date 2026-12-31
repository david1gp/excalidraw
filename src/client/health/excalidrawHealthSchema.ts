import * as v from "valibot"

export const excalidrawHealthSchema = v.looseObject({
  status: v.string(),
  database: v.optional(v.string()),
})

export type ExcalidrawHealth = v.InferOutput<typeof excalidrawHealthSchema>
