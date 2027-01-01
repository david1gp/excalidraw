import { run } from "@stricli/core"
import { excalidrawCliApplication } from "./excalidrawCliApplication.js"
import { type ExcalidrawCliContext } from "./excalidrawCliContext.js"

export async function excalidrawCliRun(args: readonly string[], context: ExcalidrawCliContext): Promise<void> {
  await run<ExcalidrawCliContext>(excalidrawCliApplication, args, context)
  if (context.process.exitCode) context.process.exitCode = 1
}
