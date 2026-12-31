import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { type ExcalidrawHealth, excalidrawHealthSchema } from "./excalidrawHealthSchema.js"

export function excalidrawHealthCheck(context: ExcalidrawClientContext): Promise<ExcalidrawResult<ExcalidrawHealth>> {
  return excalidrawRequestJson(
    context,
    { op: "excalidrawHealthCheck", method: "GET", path: "/health", anonymous: true },
    excalidrawHealthSchema,
  )
}
