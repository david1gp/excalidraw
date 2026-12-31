import { createResult, type PromiseResult } from "#result"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { type ExcalidrawConfigFile, excalidrawConfigFileSchema } from "./excalidrawConfigFileSchema.js"
import { excalidrawConfigPaths } from "./excalidrawConfigPaths.js"
import { excalidrawJsonFileRead } from "./excalidrawJsonFileRead.js"

export async function excalidrawConfigFileRead(env?: ExcalidrawConfigEnvironment): PromiseResult<ExcalidrawConfigFile> {
  const result = await excalidrawJsonFileRead(excalidrawConfigPaths(env).configFile, excalidrawConfigFileSchema)
  if (!result.success) return result
  return createResult(result.data ?? { profiles: {} })
}
