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
import { excalidrawCliOutputCheck } from "../shared/excalidrawCliOutputCheck.js"
import { excalidrawCliOutputWrite } from "../shared/excalidrawCliOutputWrite.js"
import { excalidrawCliTextArgument } from "../shared/excalidrawCliTextArgument.js"
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"

type Flags = ExcalidrawCliConnectionFlagValues & {
  readonly allowFileOrigin?: readonly string[]

  readonly output?: string
  readonly overwrite: boolean
  readonly includeDeleted: boolean
}

export const excalidrawCliDrawingsExportCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, id: string) {
    const output =
      flags.output === undefined ? undefined : await excalidrawCliOutputCheck(flags.output, flags.overwrite)
    if (output && !output.success) return excalidrawCliFail(this, { ...output, code: "io" })
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const exported = await created.data.client.drawings.export(id, { includeDeleted: flags.includeDeleted })
    if (!exported.success) return excalidrawCliFail(this, exported)
    excalidrawCliWarningsWrite(this, exported.data.warnings)
    if (!output) return excalidrawCliJsonWrite(this, exported.data.file)
    const content = `${JSON.stringify(exported.data.file, null, 2)}\n`
    const written = await excalidrawCliOutputWrite(output.data, content, flags.overwrite)
    if (!written.success) return excalidrawCliFail(this, { ...written, code: "io" })
    excalidrawCliJsonWrite(this, { path: output.data })
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      allowFileOrigin: excalidrawCliAllowFileOriginFlag,
      output: excalidrawCliTextFlag("File to write (default: stdout); prints {path}", "path"),
      overwrite: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Replace the --output file if it exists",
      },
      includeDeleted: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Keep removed elements (isDeleted:true)",
      },
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "Export a drawing as a .excalidraw file",
    fullDescription:
      'Produces {"type":"excalidraw","version":2,"source","elements","appState","files"} with images embedded as data URLs. The result can be passed to "drawings create --file".',
  },
})
