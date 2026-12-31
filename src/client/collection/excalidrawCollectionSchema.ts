import * as v from "valibot"

export const excalidrawCollectionSchema = v.looseObject({
  id: v.string(),
  name: v.string(),
})

export type ExcalidrawCollection = v.InferOutput<typeof excalidrawCollectionSchema>
