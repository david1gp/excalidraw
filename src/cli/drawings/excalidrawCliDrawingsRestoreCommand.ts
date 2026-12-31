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
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"

type Flags = ExcalidrawCliConnectionFlagValues & { readonly collection?: string }

export const excalidrawCliDrawingsRestoreCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, id: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const restored = await created.data.client.drawings.restore(id, { collectionId: flags.collection })
    if (!restored.success) return excalidrawCliFail(this, restored)
    excalidrawCliJsonWrite(this, restored.data)
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      collection: excalidrawCliTextFlag('Collection id to restore into (default "unfiled")', "id"),
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "Take a drawing out of the trash",
    fullDescription:
      'Fails if the drawing is not in the trash. List the trash with "drawings list --collection trash".',
  },
})
