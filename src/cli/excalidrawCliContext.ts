import type { ApplicationContext } from "@stricli/core"
import { type ExcalidrawFetch } from "../client/request/excalidrawFetch.js"
import { type ExcalidrawConfigEnvironment } from "../config/excalidrawConfigEnvironment.js"

// Everything a command takes from the outside, so that it can be run in process.
export type ExcalidrawCliContext = ApplicationContext & {
  readonly env: ExcalidrawConfigEnvironment
  // The current directory, whose `.env` file is read. Without it none is.
  readonly cwd?: string
  readonly fetch?: ExcalidrawFetch
  readonly stdin: NodeJS.ReadableStream & {
    readonly isTTY?: boolean
    setRawMode?: (mode: boolean) => unknown
  }
  readonly stdoutIsTerminal: boolean
  readonly stdoutWriteBytes: (bytes: Uint8Array) => void
}
