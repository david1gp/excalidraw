import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"

export function excalidrawCliWarningsWrite(context: ExcalidrawCliContext, warnings: readonly string[]): void {
  for (const warning of warnings) context.process.stderr.write(`${JSON.stringify({ warning })}\n`)
}
