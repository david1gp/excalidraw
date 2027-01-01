import { type ExcalidrawFetch } from "./excalidrawFetch.js"

export type ExcalidrawClientContext = {
  readonly baseUrl: string
  readonly apiKey?: string
  readonly fetch: ExcalidrawFetch
  readonly readTimeoutMs: number
  readonly writeTimeoutMs: number
  readonly remoteFileOrigins: readonly string[]
}
