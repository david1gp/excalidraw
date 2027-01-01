import * as v from "valibot"

export const excalidrawApiKeySchema = v.pipe(v.string(), v.regex(/^exd_[A-Za-z0-9_-]+$/))

export type ExcalidrawApiKey = v.InferOutput<typeof excalidrawApiKeySchema>
