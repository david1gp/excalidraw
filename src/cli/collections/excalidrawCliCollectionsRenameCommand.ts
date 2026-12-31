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

export const excalidrawCliCollectionsRenameCommand = buildCommand({
  func: async function (
    this: ExcalidrawCliContext,
    flags: ExcalidrawCliConnectionFlagValues,
    id: string,
    name: string,
  ) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const collection = await created.data.client.collections.rename(id, name)
    if (!collection.success) return excalidrawCliFail(this, collection)
    excalidrawCliJsonWrite(this, collection.data)
  },
  parameters: {
    flags: excalidrawCliConnectionFlags,
    positional: {
      kind: "tuple",
      parameters: [
        excalidrawCliTextArgument("Collection id", "collectionId"),
        excalidrawCliTextArgument("New name, 1 to 100 characters", "name"),
      ],
    },
  },
  docs: { brief: "Rename a collection" },
})
