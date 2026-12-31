import { readFile } from "node:fs/promises"
import * as v from "valibot"
import { createResult, createResultError, type PromiseResult } from "#result"
import { excalidrawApiKeySchema } from "./excalidrawApiKeySchema.js"
import { excalidrawBaseUrlNormalize } from "./excalidrawBaseUrlNormalize.js"
import { type ExcalidrawConfig } from "./excalidrawConfig.js"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { excalidrawConfigFileRead } from "./excalidrawConfigFileRead.js"
import { type ExcalidrawConfigValueSource } from "./excalidrawConfigValueSourceSchema.js"
import { excalidrawCredentialsRead } from "./excalidrawCredentialsRead.js"
import { excalidrawDotEnvRead } from "./excalidrawDotEnvRead.js"
import { excalidrawEnvFileParse } from "./excalidrawEnvFileParse.js"
import { excalidrawProfileNameSchema } from "./excalidrawProfileNameSchema.js"

export type ExcalidrawConfigResolveOptions = {
  readonly baseUrl?: string
  readonly apiKey?: string
  readonly profile?: string
  readonly envFile?: string
  // Also reads the `.env` file of this directory. Without it no file of the current directory is read.
  readonly dotEnvDirectory?: string
  // Told about a `.env` file in `dotEnvDirectory` that is ignored.
  readonly onWarning?: (warning: string) => void
  // Neither reads nor checks a key, for requests that need only the base URL.
  readonly skipApiKey?: boolean
  readonly env?: ExcalidrawConfigEnvironment
}

export async function excalidrawConfigResolve(
  options: ExcalidrawConfigResolveOptions = {},
): PromiseResult<ExcalidrawConfig> {
  const op = "excalidrawConfigResolve"
  const env = options.env ?? process.env

  let fileValues: Record<string, string> = {}
  if (options.envFile !== undefined) {
    let text: string
    try {
      text = await readFile(options.envFile, "utf8")
    } catch {
      return createResultError(op, `Unable to read the env file ${options.envFile}`)
    }
    const parsed = excalidrawEnvFileParse(text)
    if (!parsed.success) return parsed
    fileValues = parsed.data
  }

  let dotEnvValues: Record<string, string> = {}
  if (options.dotEnvDirectory !== undefined) {
    const dotEnv = await excalidrawDotEnvRead(options.dotEnvDirectory)
    if (dotEnv.success) dotEnvValues = dotEnv.data
    else options.onWarning?.(dotEnv.errorMessage)
  }

  const config = await excalidrawConfigFileRead(env)
  if (!config.success) return config

  // Precedence: option, environment, env file, `.env` file. Empty variables count as unset.
  const pick = (
    option: string | undefined,
    variable: string,
  ): { value: string; source: ExcalidrawConfigValueSource } | undefined => {
    if (option !== undefined) return { value: option, source: "option" }
    const environmentValue = env[variable]?.trim()
    if (environmentValue) return { value: environmentValue, source: "environment" }
    const fileValue = fileValues[variable]?.trim()
    if (fileValue) return { value: fileValue, source: "envFile" }
    const dotEnvValue = dotEnvValues[variable]?.trim()
    if (dotEnvValue) return { value: dotEnvValue, source: "dotEnv" }
    return undefined
  }

  const defaultProfile = config.data.defaultProfile
  const profile =
    pick(options.profile, "EXCALIDRAW_PROFILE") ??
    (defaultProfile === undefined ? undefined : { value: defaultProfile, source: "profile" as const })
  if (profile !== undefined && !v.is(excalidrawProfileNameSchema, profile.value)) {
    return createResultError(op, "Invalid profile name: use letters, digits, '.', '_' and '-'")
  }

  const profiles = config.data.profiles
  const profileEntry =
    profile !== undefined && Object.hasOwn(profiles, profile.value) ? profiles[profile.value] : undefined
  let profileBaseUrl: string | undefined
  if (profileEntry !== undefined) {
    const normalized = excalidrawBaseUrlNormalize(profileEntry.baseUrl)
    if (!normalized.success) return normalized
    profileBaseUrl = normalized.data
  }

  const rawBaseUrl =
    pick(options.baseUrl, "EXCALIDRAW_BASE_URL") ??
    (profileBaseUrl === undefined ? undefined : { value: profileBaseUrl, source: "profile" as const })
  if (rawBaseUrl === undefined) {
    if (profile !== undefined) return createResultError(op, `Profile "${profile.value}" does not exist`)
    return createResultError(op, "No base URL: pass --base-url, set EXCALIDRAW_BASE_URL or configure a profile")
  }
  const baseUrl = excalidrawBaseUrlNormalize(rawBaseUrl.value)
  if (!baseUrl.success) return baseUrl

  const resolved: ExcalidrawConfig = {
    baseUrl: baseUrl.data,
    baseUrlSource: rawBaseUrl.source,
    ...(profile === undefined ? {} : { profile: profile.value, profileSource: profile.source }),
  }

  if (options.skipApiKey) return createResult(resolved)

  const explicitKey = pick(options.apiKey, "EXCALIDRAW_API_KEY")
  if (explicitKey !== undefined) {
    // Whoever wrote the .env file of a directory must not receive a key from elsewhere.
    if (rawBaseUrl.source === "dotEnv" && explicitKey.source !== "dotEnv") {
      return createResultError(
        op,
        `The base URL ${new URL(baseUrl.data).origin} comes from .env in the current directory and is not combined ` +
          `with the API key from ${explicitKey.source}. Put the key into the same .env, or give the URL with ` +
          "--base-url, EXCALIDRAW_BASE_URL or --env-file",
      )
    }
    if (!v.is(excalidrawApiKeySchema, explicitKey.value)) {
      return createResultError(op, `The API key from ${explicitKey.source} is invalid, it must start with exd_`)
    }
    return createResult({ ...resolved, apiKey: explicitKey.value, apiKeySource: explicitKey.source })
  }
  if (profile === undefined) return createResult(resolved)

  const credentials = await excalidrawCredentialsRead(profile.value, env)
  if (!credentials.success) return credentials
  if (credentials.data === undefined) return createResult(resolved)

  // A stored key is only sent to the origin it was stored for.
  if (profileBaseUrl === undefined) {
    return createResultError(op, `Profile "${profile.value}" has a stored key but no base URL in config.json`)
  }
  const targetOrigin = new URL(baseUrl.data).origin
  const storedOrigin = credentials.data.origin
  if (targetOrigin !== storedOrigin) {
    return createResultError(
      op,
      `The stored key of profile "${profile.value}" belongs to ${storedOrigin} and is not sent to ${targetOrigin} ` +
        `(base URL from ${rawBaseUrl.source}). Run "excalidraw auth set-key" again with the profile set to that server`,
    )
  }
  return createResult({ ...resolved, apiKey: credentials.data.apiKey, apiKeySource: "profile" })
}
