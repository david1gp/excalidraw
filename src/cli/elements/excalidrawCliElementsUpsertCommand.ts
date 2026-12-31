import { buildCommand } from "@stricli/core"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliAllowFileOriginFlag } from "../shared/excalidrawCliAllowFileOriginFlag.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliInputRead } from "../shared/excalidrawCliInputRead.js"
import { excalidrawCliTextArgument } from "../shared/excalidrawCliTextArgument.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"
import { excalidrawCliElementsInputWrap } from "./excalidrawCliElementsInputWrap.js"

type Flags = ExcalidrawCliConnectionFlagValues & {
  readonly allowFileOrigin?: readonly string[]
  readonly file: string
}

export const excalidrawCliElementsUpsertCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, drawingId: string) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const input = await excalidrawCliInputRead(this, flags.file)
    if (!input.success) return excalidrawCliFail(this, input)
    const upserted = await created.data.client.elements.upsert(drawingId, excalidrawCliElementsInputWrap(input.data))
    if (!upserted.success) return excalidrawCliFail(this, upserted)
    const { drawing, elementIds, warnings } = upserted.data
    excalidrawCliWarningsWrite(this, warnings)
    excalidrawCliJsonWrite(this, { drawing, elementIds })
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      allowFileOrigin: excalidrawCliAllowFileOriginFlag,
      file: {
        kind: "parsed",
        parse: String,
        brief: 'JSON: one element, an array of elements, or {"elements":[...],"files":{}}; "-" reads stdin',
        placeholder: "path",
      },
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "Add elements or change them by id",
    fullDescription: [
      'An element with the "id" of an existing one changes only the given fields, e.g. {"id":"abc","x":10}.',
      'Others are added and need a "type". Versions are managed for you and concurrent saves are retried.',
      "appState is ignored. Prints {drawing, elementIds}, with generated ids.",
    ].join("\n"),
  },
})
