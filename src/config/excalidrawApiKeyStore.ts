import * as v from "valibot"
import { createResultError, type PromiseResult } from "#result"
import { excalidrawApiKeySchema } from "./excalidrawApiKeySchema.js"
import { excalidrawBaseUrlNormalize } from "./excalidrawBaseUrlNormalize.js"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { excalidrawConfigFileRead } from "./excalidrawConfigFileRead.js"
import { excalidrawCredentialsPath } from "./excalidrawCredentialsPath.js"
import { excalidrawJsonFileWrite } from "./excalidrawJsonFileWrite.js"

export async function excalidrawApiKeyStore(options: {
  readonly profile: string
  readonly apiKey: string
  readonly env?: ExcalidrawConfigEnvironment
}): PromiseResult<void> {
  const op = "excalidrawApiKeyStore"
  const path = excalidrawCredentialsPath(options.profile, options.env)
  if (!path.success) return path
  const apiKey = v.safeParse(excalidrawApiKeySchema, options.apiKey.trim())
  if (!apiKey.success) return createResultError(op, "This is not an ExcaliDash API key, it must start with exd_")
  const config = await excalidrawConfigFileRead(options.env)
  if (!config.success) return config
  // A stored key is bound to the current origin of its profile, so the profile has to exist.
  const profileEntry = Object.hasOwn(config.data.profiles, options.profile)
    ? config.data.profiles[options.profile]
    : undefined
  if (profileEntry === undefined) {
    return createResultError(op, "The profile does not exist, create it with a base URL first")
  }
  const baseUrl = excalidrawBaseUrlNormalize(profileEntry.baseUrl)
  if (!baseUrl.success) return baseUrl
  return excalidrawJsonFileWrite(path.data, { apiKey: apiKey.output, origin: new URL(baseUrl.data).origin })
}
