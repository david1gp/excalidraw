import * as v from "valibot"

// An element as the server returns it: only what the client relies on is checked.
export const excalidrawStoredElementSchema = v.looseObject({
  id: v.string(),
  type: v.optional(v.string()),
  version: v.nullish(v.number()),
  isDeleted: v.nullish(v.boolean()),
  fileId: v.nullish(v.string()),
  seed: v.optional(v.unknown()),
  index: v.optional(v.unknown()),
  containerId: v.optional(v.unknown()),
  frameId: v.optional(v.unknown()),
  boundElements: v.optional(v.unknown()),
  startBinding: v.optional(v.unknown()),
  endBinding: v.optional(v.unknown()),
})

export type ExcalidrawStoredElement = v.InferOutput<typeof excalidrawStoredElementSchema>
