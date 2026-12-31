import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { excalidrawFileDataUrl } from "../file/excalidrawFileDataUrl.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { type ExcalidrawScene } from "./excalidrawSceneSchema.js"

// Embeds referenced images, so that a drawing never points at another drawing's file.
export async function excalidrawSceneFilesInline(
  context: ExcalidrawClientContext,
  op: string,
  files: NonNullable<ExcalidrawScene["files"]>,
  drawingId?: string,
): Promise<ExcalidrawResult<Record<string, Record<string, unknown>>>> {
  const inlined: Record<string, Record<string, unknown>> = {}
  for (const [fileId, entry] of Object.entries(files)) {
    // Empty entries are what the server leaves of removed files.
    if (entry.dataURL === "") continue
    const isOwn = drawingId !== undefined && entry.dataURL === `/api/files/${drawingId}/${fileId}`
    if (isOwn) {
      inlined[fileId] = { ...entry, id: fileId }
      continue
    }
    const image = await excalidrawFileDataUrl(context, op, fileId, entry.dataURL)
    if (!image.success) return image
    inlined[fileId] = { created: Date.now(), ...entry, id: fileId, ...image.data }
  }
  return createResult(inlined)
}
