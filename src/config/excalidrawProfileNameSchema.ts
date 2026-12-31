import * as v from "valibot"

// No path separators or "..", so a name is always a plain file name.
// "constructor" and "prototype" are dropped by valibot records, and a name starting with "exd_" is a pasted key.
export const excalidrawProfileNameSchema = v.pipe(
  v.string(),
  v.maxLength(64),
  v.regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/),
  v.check((name) => !name.includes("..") && !name.startsWith("exd_") && !["constructor", "prototype"].includes(name)),
)

export type ExcalidrawProfileName = v.InferOutput<typeof excalidrawProfileNameSchema>
