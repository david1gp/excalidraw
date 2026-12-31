import * as v from "valibot"

export const excalidrawConfigValueSourceSchema = v.picklist(["option", "environment", "envFile", "dotEnv", "profile"])

export type ExcalidrawConfigValueSource = v.InferOutput<typeof excalidrawConfigValueSourceSchema>
