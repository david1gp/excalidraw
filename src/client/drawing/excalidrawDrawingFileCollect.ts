import { createResult } from "#result"
import { type ExcalidrawStoredElement } from "../element/excalidrawStoredElementSchema.js"
import { type ExcalidrawError } from "../error/excalidrawError.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { excalidrawFileDataUrl } from "../file/excalidrawFileDataUrl.js"
import { excalidrawFileReferenceResolve } from "../file/excalidrawFileReferenceResolve.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { type ExcalidrawFile } from "../scene/excalidrawFile.js"
import { type ExcalidrawDrawing } from "./excalidrawDrawingSchema.js"

export type ExcalidrawDrawingFileCollectData = {
  readonly files: ExcalidrawFile["files"]
  readonly warnings: string[]
  // Images that were not downloaded because their reference is not allowed.
  readonly refused: ExcalidrawError[]
}

// Downloads the images of the given elements. The server also keeps files of replaced scenes, those are left out.
export async function excalidrawDrawingFileCollect(
  context: ExcalidrawClientContext,
  op: string,
  drawing: ExcalidrawDrawing,
  elements: readonly ExcalidrawStoredElement[],
): Promise<ExcalidrawResult<ExcalidrawDrawingFileCollectData>> {
  const files: ExcalidrawFile["files"] = {}
  const warnings: string[] = []
  const refused: ExcalidrawError[] = []
  for (const fileId of new Set(elements.flatMap((element) => (element.fileId ? [element.fileId] : [])))) {
    const entry = Object.hasOwn(drawing.files, fileId) ? drawing.files[fileId] : undefined
    if (!entry?.dataURL) {
      warnings.push(`Image "${fileId}" has no stored data and is missing from the export`)
      continue
    }
    if (!entry.dataURL.startsWith("data:")) {
      const target = excalidrawFileReferenceResolve(context, op, fileId, entry.dataURL)
      if (!target.success) {
        refused.push(target)
        continue
      }
    }
    const image = await excalidrawFileDataUrl(context, op, fileId, entry.dataURL)
    if (!image.success) return image
    files[fileId] = { ...entry, id: fileId, ...image.data }
  }
  return createResult({ files, warnings, refused })
}
