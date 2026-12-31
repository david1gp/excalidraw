import { run } from "@stricli/core"
import { excalidrawCliApplication } from "./excalidrawCliApplication.js"
import { type ExcalidrawCliContext } from "./excalidrawCliContext.js"

export async function excalidrawCliRun(args: readonly string[], context: ExcalidrawCliContext): Promise<void> {
  await run<ExcalidrawCliContext>(excalidrawCliApplication, args, context)
  // Argument errors and unknown commands have their own codes, callers only get 0 or 1.
  if (context.process.exitCode) context.process.exitCode = 1
}
