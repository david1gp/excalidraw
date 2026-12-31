import * as v from "valibot"

export const excalidrawDrawingSortFieldSchema = v.picklist(["name", "createdAt", "updatedAt"])

export type ExcalidrawDrawingSortField = v.InferOutput<typeof excalidrawDrawingSortFieldSchema>
