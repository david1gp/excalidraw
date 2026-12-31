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

type Flags = ExcalidrawCliConnectionFlagValues & { readonly includeDeleted: boolean }

export const excalidrawCliElementsListCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, drawingId: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const list = await created.data.client.elements.list(drawingId, { includeDeleted: flags.includeDeleted })
    if (!list.success) return excalidrawCliFail(this, list)
    excalidrawCliJsonWrite(this, list.data)
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      includeDeleted: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Also show removed elements (isDeleted:true)",
      },
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "List the elements of a drawing",
    fullDescription: "Prints {version, elements:[...]}: the drawing version and the elements in drawing order.",
  },
})
