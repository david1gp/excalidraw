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
import { excalidrawCliInputRead } from "../shared/excalidrawCliInputRead.js"
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"

type Flags = ExcalidrawCliConnectionFlagValues & {
  readonly allowFileOrigin?: readonly string[]

  readonly name?: string
  readonly collection?: string
  readonly file?: string
}

export const excalidrawCliDrawingsCreateCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const scene = flags.file === undefined ? undefined : await excalidrawCliInputRead(this, flags.file)
    if (scene && !scene.success) return excalidrawCliFail(this, scene)
    const drawing = await created.data.client.drawings.create({
      name: flags.name,
      collectionId: flags.collection,
      scene: scene?.data,
    })
    if (!drawing.success) return excalidrawCliFail(this, drawing)
    excalidrawCliWarningsWrite(this, drawing.data.warnings)
    const url = excalidrawDrawingUrl(created.data.client.baseUrl, drawing.data.drawing.id)
    if (!url.success) return excalidrawCliFail(this, url)
    excalidrawCliJsonWrite(this, { ...drawing.data.drawing, url: url.data })
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      allowFileOrigin: excalidrawCliAllowFileOriginFlag,
      name: excalidrawCliTextFlag("Drawing name, 1 to 255 characters", "name"),
      collection: excalidrawCliTextFlag('Collection id or "unfiled" (default)', "id"),
      file: excalidrawCliTextFlag(
        'Scene to start with: a .excalidraw file or {"elements":[...],"appState":{},"files":{}}; "-" reads stdin',
        "path",
      ),
    },
  },
  docs: {
    brief: "Create a drawing",
    fullDescription: [
      "Creates a drawing, empty without --file, and prints its metadata (id, version, url, ...).",
      'Every element needs a "type" (rectangle, ellipse, diamond, text, arrow, line, freedraw, image, frame);',
      "give x, y, width, height. Missing id, version, seed, text size and arrow points are filled in.",
      'Images go into "files": {"<fileId>":{"mimeType":"image/png","dataURL":"data:image/png;base64,..."}}',
      "with an image element whose fileId is that id.",
    ].join("\n"),
  },
})
