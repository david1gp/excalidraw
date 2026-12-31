import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"

export type ExcalidrawFileTarget = {
  readonly url: string
  // A file of the configured server: the only kind of download that gets the key.
  readonly own: boolean
}

// Decides what a file reference may download. Scene files can name any URL, so everything else is refused.
export function excalidrawFileReferenceResolve(
  context: ExcalidrawClientContext,
  op: string,
  fileId: string,
  reference: string,
): ExcalidrawResult<ExcalidrawFileTarget> {
  const relative = reference.startsWith("/api/files/")
  const full = relative ? `${context.baseUrl}${reference}` : reference
  if (!(relative || /^https?:\/\//i.test(reference)) || !URL.canParse(full)) {
    return excalidrawErrorCreate(op, "validation", `Image ${JSON.stringify(fileId)} has an invalid file reference`)
  }
  // Parsing resolves "..", also written as "%2e%2e", so the check sees the path that would be requested.
  const url = new URL(full)
  const base = new URL(context.baseUrl)
  const prefix = `${base.pathname.replace(/\/$/, "")}/api/files/`
  const plain = url.username === "" && url.password === ""
  if (plain && url.origin === base.origin && url.search === "" && url.pathname.startsWith(prefix)) {
    const ids = /^([\w-]{1,200})\/([\w-]{1,200})$/.exec(url.pathname.slice(prefix.length))
    if (ids) return createResult({ url: `${context.baseUrl}/api/files/${ids[1]}/${ids[2]}`, own: true })
  }
  if (plain && context.remoteFileOrigins.includes(url.origin)) return createResult({ url: url.href, own: false })
  const what = url.origin === base.origin ? `a path on ${url.origin} that is not a file of this server` : url.origin
  return excalidrawErrorCreate(
    op,
    "validation",
    `Image ${JSON.stringify(fileId)} refers to ${what}, which is not downloaded. To allow it, use --allow-file-origin ${url.origin} (library option remoteFileOrigins)`,
  )
}
