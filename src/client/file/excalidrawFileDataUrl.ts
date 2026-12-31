import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawFileDownload } from "./excalidrawFileDownload.js"
import { excalidrawFileReferenceResolve } from "./excalidrawFileReferenceResolve.js"
import { excalidrawImageMimeTypes } from "./excalidrawImageMimeTypes.js"

// Turns a file's dataURL field (data URL, "/api/files/..." or http URL) into a real data URL.
export async function excalidrawFileDataUrl(
  context: ExcalidrawClientContext,
  op: string,
  fileId: string,
  reference: string,
): Promise<ExcalidrawResult<{ dataURL: string; mimeType: string }>> {
  if (reference.startsWith("data:")) {
    const match = /^data:([^;,]+);base64,[A-Za-z0-9+/=\s]+$/.exec(reference)
    const mimeType = match?.[1]?.toLowerCase()
    if (mimeType === undefined || !excalidrawImageMimeTypes.includes(mimeType)) {
      return excalidrawErrorCreate(op, "validation", "An image has an invalid or unsupported data URL")
    }
    return createResult({ dataURL: reference, mimeType })
  }

  const target = excalidrawFileReferenceResolve(context, op, fileId, reference)
  if (!target.success) return target
  const downloaded = await excalidrawFileDownload(context, op, target.data)
  if (!downloaded.success) return downloaded
  const { bytes, mimeType } = downloaded.data
  return createResult({ dataURL: `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`, mimeType })
}
