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
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"
import { excalidrawCliWholeNumberParse } from "../shared/excalidrawCliWholeNumberParse.js"

type Flags = ExcalidrawCliConnectionFlagValues & {
  readonly allowFileOrigin?: readonly string[]

  readonly name?: string
  readonly collection?: string
  readonly file?: string
  readonly version?: number
  readonly force: boolean
}

export const excalidrawCliDrawingsUpdateCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags, id: string) {
    const { name, collection, file, version, force } = flags
    let problem: string | undefined
    if (name === undefined && collection === undefined && file === undefined) {
      problem = "Nothing to update: give --name, --collection or --file"
    } else if (file === undefined && (version !== undefined || force)) {
      problem = "--version and --force only apply to --file"
    } else if (file !== undefined && version === undefined && !force) {
      problem = 'Replacing the scene needs --version <n> (see "drawings get") or --force'
    } else if (version !== undefined && force) {
      problem = "Give either --version or --force, not both"
    }
    if (problem !== undefined) return excalidrawCliFail(this, { code: "usage", errorMessage: problem })

    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const scene = file === undefined ? undefined : await excalidrawCliInputRead(this, file)
    if (scene && !scene.success) return excalidrawCliFail(this, scene)
    const updated = await created.data.client.drawings.update(id, {
      name,
      collectionId: collection,
      scene: scene?.data,
      version,
      force,
    })
    if (!updated.success) {
      const hint = "Read the drawing again and repeat with --version <currentVersion>, or overwrite with --force"
      return excalidrawCliFail(this, updated, hint)
    }
    excalidrawCliWarningsWrite(this, updated.data.warnings)
    excalidrawCliJsonWrite(this, updated.data.drawing)
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      allowFileOrigin: excalidrawCliAllowFileOriginFlag,
      name: excalidrawCliTextFlag("New name", "name"),
      collection: excalidrawCliTextFlag('Move to this collection id, "unfiled" or "trash"', "id"),
      file: excalidrawCliTextFlag(
        'Replaces the whole scene: a .excalidraw file or {"elements":[...],"appState":{},"files":{}}; "-" reads stdin',
        "path",
      ),
      version: {
        kind: "parsed",
        parse: excalidrawCliWholeNumberParse,
        optional: true,
        brief: "Version the new scene is based on; fails if the drawing changed since (with --file)",
        placeholder: "n",
      },
      force: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Replace the scene without a version check, losing other changes (with --file)",
      },
    },
    positional: { kind: "tuple", parameters: [excalidrawCliTextArgument("Drawing id", "drawingId")] },
  },
  docs: {
    brief: "Rename, move or replace the scene of a drawing",
    fullDescription: [
      "Needs at least one of --name, --collection, --file. --file needs --version or --force.",
      'On a version conflict the error has code "conflict" and currentVersion: read the drawing again first.',
      'To change single elements use "elements upsert" instead of replacing the scene.',
    ].join("\n"),
  },
})
