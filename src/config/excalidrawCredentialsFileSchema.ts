import * as v from "valibot"
import { excalidrawApiKeySchema } from "./excalidrawApiKeySchema.js"

export const excalidrawCredentialsFileSchema = v.object({
  apiKey: excalidrawApiKeySchema,
  // The only origin the key is sent to.
  origin: v.pipe(
    v.string(),
    v.check((origin) => URL.canParse(origin) && new URL(origin).origin === origin),
  ),
})

export type ExcalidrawCredentialsFile = v.InferOutput<typeof excalidrawCredentialsFileSchema>
