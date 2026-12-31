import { buildCommand } from "@stricli/core"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliTextArgument } from "../shared/excalidrawCliTextArgument.js"

export const excalidrawCliElementsRemoveCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues, ...ids: string[]) {
    const [drawingId, ...elementIds] = ids
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const removed = await created.data.client.elements.remove(drawingId!, elementIds)
    if (!removed.success) return excalidrawCliFail(this, removed)
    excalidrawCliJsonWrite(this, removed.data)
  },
  parameters: {
    flags: excalidrawCliConnectionFlags,
    positional: {
      kind: "array",
      minimum: 2,
      parameter: excalidrawCliTextArgument("The drawing id, followed by one or more element ids", "id"),
    },
  },
  docs: {
    brief: "Remove elements from a drawing",
    fullDescription: [
      "Usage: excalidraw elements remove <drawingId> <elementId> [<elementId>...]",
      'Elements stay stored as isDeleted:true. An unknown id is an error. Put "--" before ids that start with "-".',
    ].join("\n"),
  },
})
