import { createResultError, type PromiseResult } from "#result"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { excalidrawConfigFileRead } from "./excalidrawConfigFileRead.js"
import { excalidrawConfigPaths } from "./excalidrawConfigPaths.js"
import { excalidrawJsonFileWrite } from "./excalidrawJsonFileWrite.js"

export async function excalidrawProfileDefaultSet(options: {
  readonly profile: string
  readonly env?: ExcalidrawConfigEnvironment
}): PromiseResult<void> {
  const op = "excalidrawProfileDefaultSet"
  const config = await excalidrawConfigFileRead(options.env)
  if (!config.success) return config
  if (!Object.hasOwn(config.data.profiles, options.profile)) {
    return createResultError(op, "The profile does not exist, create it with a base URL first")
  }
  return excalidrawJsonFileWrite(excalidrawConfigPaths(options.env).configFile, {
    ...config.data,
    defaultProfile: options.profile,
  })
}
