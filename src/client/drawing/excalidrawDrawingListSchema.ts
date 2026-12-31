import * as v from "valibot"
import { excalidrawDrawingSummarySchema } from "./excalidrawDrawingSummarySchema.js"

export const excalidrawDrawingListSchema = v.looseObject({
  drawings: v.array(excalidrawDrawingSummarySchema),
  totalCount: v.number(),
  limit: v.optional(v.number()),
  offset: v.optional(v.number()),
})

export type ExcalidrawDrawingList = v.InferOutput<typeof excalidrawDrawingListSchema>
