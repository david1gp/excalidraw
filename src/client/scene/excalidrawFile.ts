import { type ExcalidrawStoredElement } from "../element/excalidrawStoredElementSchema.js"

export type ExcalidrawFile = {
  readonly type: "excalidraw"
  readonly version: 2
  readonly source: string
  readonly elements: ExcalidrawStoredElement[]
  readonly appState: Record<string, unknown>
  readonly files: Record<string, Record<string, unknown>>
}
