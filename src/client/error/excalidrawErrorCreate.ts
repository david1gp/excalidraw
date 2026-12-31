import { type ExcalidrawError } from "./excalidrawError.js"
import { type ExcalidrawErrorCode } from "./excalidrawErrorCodeSchema.js"

export function excalidrawErrorCreate(
  op: string,
  code: ExcalidrawErrorCode,
  errorMessage: string,
  details: { statusCode?: number; serverMessage?: string; currentVersion?: number } = {},
): ExcalidrawError {
  return { success: false, op, code, errorMessage, ...details }
}
