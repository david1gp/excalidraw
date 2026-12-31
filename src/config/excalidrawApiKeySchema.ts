import * as v from "valibot"

// Restricting the characters keeps a broken key out of HTTP headers, whose errors would echo it.
export const excalidrawApiKeySchema = v.pipe(v.string(), v.regex(/^exd_[A-Za-z0-9_-]+$/))

export type ExcalidrawApiKey = v.InferOutput<typeof excalidrawApiKeySchema>
