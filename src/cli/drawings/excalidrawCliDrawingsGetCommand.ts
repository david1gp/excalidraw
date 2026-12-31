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

export const excalidrawCliDrawingsGetCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues, id: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const drawing = await created.data.client.drawings.get(id)
    if (!drawing.success) return excalidrawCliFail(this, drawing)
    excalidrawCliJsonWrite(this, drawing.data)
  },
  parameters: {
    flags: excalidrawCliConnectionFlags,
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "Print one drawing as stored",
    fullDescription:
      'Prints metadata (including version, needed to replace the scene), elements (also removed ones, isDeleted:true), appState and files (images as server paths). For a self-contained .excalidraw file use "drawings export".',
  },
})
