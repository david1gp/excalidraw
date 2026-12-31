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

export const excalidrawCliCollectionsDeleteCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues, id: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const deleted = await created.data.client.collections.delete(id)
    if (!deleted.success) return excalidrawCliFail(this, deleted)
    excalidrawCliJsonWrite(this, { id: deleted.data.id, action: "deleted" })
  },
  parameters: {
    flags: excalidrawCliConnectionFlags,
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Collection id", "collectionId")] },
  },
  docs: {
    brief: "Delete a collection (its drawings are kept)",
    fullDescription: "Deletes the collection. Its drawings move to unfiled. There is no confirmation prompt.",
  },
})
