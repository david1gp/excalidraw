import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { type ExcalidrawCliErrorDetails, excalidrawCliErrorFormat } from "./excalidrawCliErrorFormat.js"

// Reports a failed result. `conflictHint` says how to continue after a version conflict.
export function excalidrawCliFail(
  context: ExcalidrawCliContext,
  error: ExcalidrawCliErrorDetails,
  conflictHint = "Run the command again",
): void {
  let { errorMessage } = error
  if (error.code === "conflict") errorMessage = `${errorMessage.replace(/\.+$/, "")}. ${conflictHint}`
  if (error.code === "unauthorized" && error.statusCode === undefined) {
    errorMessage += '. Store one with "excalidraw auth set-key" or set EXCALIDRAW_API_KEY'
  }
  context.process.stderr.write(`${excalidrawCliErrorFormat({ ...error, errorMessage })}\n`)
  context.process.exitCode = 1
}
