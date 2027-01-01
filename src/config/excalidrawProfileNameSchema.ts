import * as v from "valibot"

export const excalidrawProfileNameSchema = v.pipe(
  v.string(),
  v.maxLength(64),
  v.regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/),
  v.check((name) => !name.includes("..") && !name.startsWith("exd_") && !["constructor", "prototype"].includes(name)),
)

export type ExcalidrawProfileName = v.InferOutput<typeof excalidrawProfileNameSchema>
