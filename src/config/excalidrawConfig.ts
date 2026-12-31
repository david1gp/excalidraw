import { type ExcalidrawConfigValueSource } from "./excalidrawConfigValueSource.js"

export type ExcalidrawConfig = {
  readonly baseUrl: string
  readonly baseUrlSource: ExcalidrawConfigValueSource
  readonly apiKey?: string
  readonly apiKeySource?: ExcalidrawConfigValueSource
  readonly profile?: string
  readonly profileSource?: ExcalidrawConfigValueSource
}
