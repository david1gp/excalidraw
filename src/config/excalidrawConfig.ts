import { type ExcalidrawConfigValueSource } from "./excalidrawConfigValueSourceSchema.js"

export type ExcalidrawConfig = {
  readonly baseUrl: string
  readonly baseUrlSource: ExcalidrawConfigValueSource
  readonly apiKey?: string
  readonly apiKeySource?: ExcalidrawConfigValueSource
  readonly profile?: string
  readonly profileSource?: ExcalidrawConfigValueSource
}
