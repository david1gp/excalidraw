import type { ApplicationContext } from "@stricli/core"
import { type ExcalidrawFetch } from "../client/request/excalidrawFetch.js"
import { type ExcalidrawConfigEnvironment } from "../config/excalidrawConfigEnvironment.js"

export type ExcalidrawCliContext = ApplicationContext & {
  readonly env: ExcalidrawConfigEnvironment
  readonly cwd?: string
  readonly fetch?: ExcalidrawFetch
  readonly stdin: NodeJS.ReadableStream & {
    readonly isTTY?: boolean
    setRawMode?: (mode: boolean) => unknown
  }
  readonly stdoutIsTerminal: boolean
  readonly stdoutWriteBytes: (bytes: Uint8Array) => void
}
