import { unlink } from "node:fs/promises"
import { createResult, createResultError, type PromiseResult } from "#result"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { excalidrawConfigFileRead } from "./excalidrawConfigFileRead.js"
import { excalidrawConfigPaths } from "./excalidrawConfigPaths.js"
import { excalidrawCredentialsPath } from "./excalidrawCredentialsPath.js"
import { excalidrawJsonFileWrite } from "./excalidrawJsonFileWrite.js"

export async function excalidrawProfileUnset(options: {
  readonly profile: string
  readonly env?: ExcalidrawConfigEnvironment
}): PromiseResult<void> {
  const op = "excalidrawProfileUnset"
  const credentialsPath = excalidrawCredentialsPath(options.profile, options.env)
  if (!credentialsPath.success) return credentialsPath
  const config = await excalidrawConfigFileRead(options.env)
  if (!config.success) return config

  // The key goes first, so a failure never leaves a stored key without its profile.
  let credentialsRemoved = false
  try {
    await unlink(credentialsPath.data)
    credentialsRemoved = true
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
      return createResultError(op, `Unable to remove ${credentialsPath.data}`)
    }
  }

  if (!Object.hasOwn(config.data.profiles, options.profile)) {
    if (credentialsRemoved) return createResult(undefined)
    return createResultError(op, "The profile does not exist")
  }
  const { [options.profile]: _removed, ...profiles } = config.data.profiles
  const defaultProfile = config.data.defaultProfile === options.profile ? undefined : config.data.defaultProfile
  return excalidrawJsonFileWrite(excalidrawConfigPaths(options.env).configFile, { defaultProfile, profiles })
}
