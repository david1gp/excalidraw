import * as v from "valibot"

export const excalidrawSortDirectionSchema = v.picklist(["asc", "desc"])

export type ExcalidrawSortDirection = v.InferOutput<typeof excalidrawSortDirectionSchema>
