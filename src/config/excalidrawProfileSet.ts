import * as v from "valibot"
import { createResultError, type PromiseResult } from "#result"
import { excalidrawBaseUrlNormalize } from "./excalidrawBaseUrlNormalize.js"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { excalidrawConfigFileRead } from "./excalidrawConfigFileRead.js"
import { excalidrawConfigPaths } from "./excalidrawConfigPaths.js"
import { excalidrawJsonFileWrite } from "./excalidrawJsonFileWrite.js"
import { excalidrawProfileNameSchema } from "./excalidrawProfileNameSchema.js"

export async function excalidrawProfileSet(options: {
  readonly profile: string
  readonly baseUrl: string
  readonly makeDefault?: boolean
  readonly env?: ExcalidrawConfigEnvironment
}): PromiseResult<void> {
  const op = "excalidrawProfileSet"
  if (!v.is(excalidrawProfileNameSchema, options.profile)) {
    return createResultError(op, "Invalid profile name: use letters, digits, '.', '_' and '-'")
  }
  const baseUrl = excalidrawBaseUrlNormalize(options.baseUrl)
  if (!baseUrl.success) return baseUrl
  const config = await excalidrawConfigFileRead(options.env)
  if (!config.success) return config

  return excalidrawJsonFileWrite(excalidrawConfigPaths(options.env).configFile, {
    defaultProfile: options.makeDefault ? options.profile : (config.data.defaultProfile ?? options.profile),
    profiles: { ...config.data.profiles, [options.profile]: { baseUrl: baseUrl.data } },
  })
}
