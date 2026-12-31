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

type Flags = ExcalidrawCliConnectionFlagValues & { readonly permanent: boolean }

export const excalidrawCliDrawingsDeleteCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, id: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const deleted = await created.data.client.drawings.delete(id, { permanent: flags.permanent })
    if (!deleted.success) return excalidrawCliFail(this, deleted)
    excalidrawCliJsonWrite(this, { id, action: deleted.data.permanent ? "deletedPermanently" : "movedToTrash" })
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      permanent: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Delete for good instead of moving to the trash; cannot be undone",
      },
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "Move a drawing to the trash, or delete it for good",
    fullDescription:
      'Moves to the trash by default (undo with "drawings restore"). There is no confirmation prompt. Prints {id,action} where action is "movedToTrash" or "deletedPermanently".',
  },
})
