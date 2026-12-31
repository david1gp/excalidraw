import { type ExcalidrawFetch } from "./excalidrawFetch.js"

export type ExcalidrawClientContext = {
  readonly baseUrl: string
  readonly apiKey?: string
  readonly fetch: ExcalidrawFetch
  readonly readTimeoutMs: number
  readonly writeTimeoutMs: number
  // Origins besides the server's files that images may be downloaded from.
  readonly remoteFileOrigins: readonly string[]
}
