import { type ResultErr } from "#result"
import { type ExcalidrawErrorCode } from "./excalidrawErrorCodeSchema.js"

export type ExcalidrawError = ResultErr & {
  code: ExcalidrawErrorCode
  statusCode?: number
  serverMessage?: string
  // Set for version conflicts.
  currentVersion?: number
}
