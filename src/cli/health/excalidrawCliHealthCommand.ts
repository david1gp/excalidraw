import { buildCommand } from "@stricli/core"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"

export const excalidrawCliHealthCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues) {
    const created = await excalidrawCliClientCreate(this, flags, { skipApiKey: true })
    if (!created.success) return excalidrawCliFail(this, created)
    const health = await created.data.client.health()
    if (!health.success) return excalidrawCliFail(this, health)
    excalidrawCliJsonWrite(this, health.data)
  },
  parameters: { flags: excalidrawCliConnectionFlags },
  docs: {
    brief: "Check that the server is up (needs no API key)",
    fullDescription:
      'Calls GET /api/health without an API key and prints the server answer, e.g. {"status":"ok"}. To test the key use "auth status".',
  },
})
