import * as v from "valibot"
import { excalidrawProfileNameSchema } from "./excalidrawProfileNameSchema.js"

export const excalidrawConfigFileSchema = v.object({
  defaultProfile: v.optional(excalidrawProfileNameSchema),
  profiles: v.optional(v.record(excalidrawProfileNameSchema, v.object({ baseUrl: v.string() })), {}),
})

export type ExcalidrawConfigFile = v.InferOutput<typeof excalidrawConfigFileSchema>
