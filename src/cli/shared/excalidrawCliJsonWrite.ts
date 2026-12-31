import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"

export function excalidrawCliJsonWrite(context: ExcalidrawCliContext, value: unknown): void {
  context.process.stdout.write(`${JSON.stringify(value, null, 2)}\n`)
}
