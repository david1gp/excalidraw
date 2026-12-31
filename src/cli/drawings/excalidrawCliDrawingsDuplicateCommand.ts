import { buildCommand } from "@stricli/core"
import { excalidrawDrawingUrl } from "../../client/drawing/excalidrawDrawingUrl.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliAllowFileOriginFlag } from "../shared/excalidrawCliAllowFileOriginFlag.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliTextArgument } from "../shared/excalidrawCliTextArgument.js"
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"

type Flags = ExcalidrawCliConnectionFlagValues & {
  readonly allowFileOrigin?: readonly string[]
  readonly name?: string
  readonly collection?: string
}

export const excalidrawCliDrawingsDuplicateCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, id: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const copy = await created.data.client.drawings.duplicate(id, {
      name: flags.name,
      collectionId: flags.collection,
    })
    if (!copy.success) return excalidrawCliFail(this, copy)
    excalidrawCliWarningsWrite(this, copy.data.warnings)
    const url = excalidrawDrawingUrl(created.data.client.baseUrl, copy.data.drawing.id)
    if (!url.success) return excalidrawCliFail(this, url)
    excalidrawCliJsonWrite(this, { ...copy.data.drawing, url: url.data })
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      allowFileOrigin: excalidrawCliAllowFileOriginFlag,
      name: excalidrawCliTextFlag('Name of the copy (default: "<name> (Copy)")', "name"),
      collection: excalidrawCliTextFlag('Collection id or "unfiled" (default: that of the original)', "id"),
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id to copy", "drawingId")] },
  },
  docs: {
    brief: "Copy a drawing including its images",
    fullDescription: "Creates a copy that owns its images and prints the new drawing's metadata and url.",
  },
})
