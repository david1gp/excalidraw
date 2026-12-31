import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestSend } from "../request/excalidrawRequestSend.js"
import { excalidrawResponseError } from "../request/excalidrawResponseError.js"
import { type ExcalidrawFileTarget } from "./excalidrawFileReferenceResolve.js"
import { excalidrawImageMimeTypes } from "./excalidrawImageMimeTypes.js"

export type ExcalidrawFileContent = {
  readonly bytes: Uint8Array
  readonly mimeType: string
}

// The server's limit for one image.
const maxBytes = 100 * 1024 * 1024

// Follows redirects (S3 storage) itself, so that the key and the allowed origins are checked at every hop.
export async function excalidrawFileDownload(
  context: ExcalidrawClientContext,
  op: string,
  target: ExcalidrawFileTarget,
): Promise<ExcalidrawResult<ExcalidrawFileContent>> {
  let url = target.url
  for (let hop = 0; hop < 5; hop++) {
    // Only the file of the configured server gets the key, never where it redirects to.
    const anonymous = !target.own || hop > 0
    const request = { op, method: "GET", url, anonymous, maxBytes, headers: { Accept: "*/*" } } as const
    const response = await excalidrawRequestSend(context, request)
    if (!response.success) return response
    const { status, headers, body } = response.data
    if ([301, 302, 303, 307, 308].includes(status)) {
      const location = headers.get("location")
      if (location === null || !URL.canParse(location, url)) {
        return excalidrawErrorCreate(op, "invalidResponse", "The file redirect has no usable target")
      }
      const next = new URL(location, url)
      if (next.protocol !== "http:" && next.protocol !== "https:") {
        return excalidrawErrorCreate(op, "invalidResponse", "The file redirect leaves http")
      }
      if (!target.own && !context.remoteFileOrigins.includes(next.origin)) {
        return excalidrawErrorCreate(
          op,
          "validation",
          `The file redirects to ${next.origin}, which is not an allowed file origin`,
        )
      }
      url = next.href
      continue
    }
    if (status !== 200) return excalidrawResponseError(context, request, response.data)
    const mimeType = (headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase()
    if (!excalidrawImageMimeTypes.includes(mimeType)) {
      return excalidrawErrorCreate(op, "invalidResponse", "A downloaded file is not a supported image")
    }
    return createResult({ bytes: body, mimeType })
  }
  return excalidrawErrorCreate(op, "invalidResponse", "The file download redirects too often")
}
