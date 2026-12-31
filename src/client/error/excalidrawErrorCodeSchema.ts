import * as v from "valibot"

export const excalidrawErrorCodeSchema = v.picklist([
  "unauthorized",
  "forbidden",
  "notFound",
  "conflict",
  "validation",
  "rateLimited",
  "server",
  "network",
  "invalidResponse",
])

export type ExcalidrawErrorCode = v.InferOutput<typeof excalidrawErrorCodeSchema>
