import type { CommandContext } from "@stricli/core"
import { buildCommand } from "@stricli/core"
import { packageVersion } from "../packageVersion.js"

export const excalidrawCliVersionCommand = buildCommand<Record<never, never>, [], CommandContext>({
  func: function () {
    this.process.stdout.write(`${packageVersion}\n`)
  },
  parameters: {},
  docs: {
    brief: "Print version information",
  },
})
