import { buildCommand } from "@stricli/core"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"

export const excalidrawCliCollectionsListCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const list = await created.data.client.collections.list()
    if (!list.success) return excalidrawCliFail(this, list)
    excalidrawCliJsonWrite(this, list.data)
  },
  parameters: { flags: excalidrawCliConnectionFlags },
  docs: {
    brief: "List collections",
    fullDescription: 'Prints [{id,name,...}]. The list includes the built-in "trash".',
  },
})
