import { excalidrawCliTextFlag } from "./excalidrawCliTextFlag.js"
import { excalidrawCliTimeoutParse } from "./excalidrawCliTimeoutParse.js"

export type ExcalidrawCliConnectionFlagValues = {
  readonly baseUrl?: string
  readonly profile?: string
  readonly envFile?: string
  // Seconds.
  readonly timeout?: number
}

// Shared by all commands that resolve a server. There is deliberately no flag for the API key.
export const excalidrawCliConnectionFlags = {
  baseUrl: excalidrawCliTextFlag(
    "Server site URL, e.g. https://excalidraw.example.com (overrides EXCALIDRAW_BASE_URL and the profile)",
    "url",
  ),
  profile: excalidrawCliTextFlag("Stored profile to use (overrides EXCALIDRAW_PROFILE and the default)", "name"),
  envFile: excalidrawCliTextFlag(
    "File with EXCALIDRAW_BASE_URL, EXCALIDRAW_API_KEY and EXCALIDRAW_PROFILE lines",
    "path",
  ),
  timeout: {
    kind: "parsed",
    parse: excalidrawCliTimeoutParse,
    optional: true,
    brief: "Seconds to wait for each request (default: 30 for reads, 300 for writes)",
    placeholder: "seconds",
  },
} as const
