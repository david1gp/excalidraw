import { buildCommand } from "@stricli/core"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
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

type Flags = ExcalidrawCliConnectionFlagValues & { readonly output?: string; readonly overwrite: boolean }

export const excalidrawCliFilesGetCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, drawingId: string, fileId: string) {
    if (flags.output === undefined && this.stdoutIsTerminal) {
      return excalidrawCliFail(this, {
        code: "usage",
        errorMessage: "Refusing to write image bytes to a terminal: pass --output <path> or redirect stdout",
      })
    }
    const output =
      flags.output === undefined ? undefined : await excalidrawCliOutputCheck(flags.output, flags.overwrite)
    if (output && !output.success) return excalidrawCliFail(this, { ...output, code: "io" })
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const file = await created.data.client.files.get(drawingId, fileId)
    if (!file.success) return excalidrawCliFail(this, file)
    if (!output) return this.stdoutWriteBytes(file.data.bytes)
    const written = await excalidrawCliOutputWrite(output.data, file.data.bytes, flags.overwrite)
    if (!written.success) return excalidrawCliFail(this, { ...written, code: "io" })
    excalidrawCliJsonWrite(this, { path: output.data })
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      output: excalidrawCliTextFlag("File to write; prints {path}. Without it raw bytes go to stdout", "path"),
      overwrite: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Replace the --output file if it exists",
      },
    },
    positional: {
      kind: "tuple",
      parameters: [
        excalidrawCliTextArgument("Drawing id", "drawingId"),
        excalidrawCliTextArgument('File id: a key of "files", or the fileId of an image element', "fileId"),
      ],
    },
  },
  docs: {
    brief: "Download an image of a drawing",
    fullDescription:
      "Writes the image bytes. This is the one command whose stdout is not JSON (without --output); it refuses a terminal.",
  },
})
