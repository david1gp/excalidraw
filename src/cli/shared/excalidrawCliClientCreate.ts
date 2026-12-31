import { createResult, type ResultErr, type ResultOk } from "#result"
import { type ExcalidrawError } from "../../client/error/excalidrawError.js"
import { type ExcalidrawClient } from "../../client/excalidrawClient.js"
import { excalidrawClientCreate } from "../../client/excalidrawClientCreate.js"
import { type ExcalidrawConfig } from "../../config/excalidrawConfig.js"
import { excalidrawConfigResolve } from "../../config/excalidrawConfigResolve.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { type ExcalidrawCliConnectionFlagValues } from "./excalidrawCliConnectionFlags.js"
import { excalidrawCliWarningsWrite } from "./excalidrawCliWarningsWrite.js"

export async function excalidrawCliClientCreate(
  context: ExcalidrawCliContext,
  flags: ExcalidrawCliConnectionFlagValues & { readonly allowFileOrigin?: readonly string[] },
  options: { readonly skipApiKey?: boolean } = {},
): Promise<ResultOk<{ client: ExcalidrawClient; config: ExcalidrawConfig }> | ResultErr | ExcalidrawError> {
  const config = await excalidrawConfigResolve({
    baseUrl: flags.baseUrl,
    profile: flags.profile,
    envFile: flags.envFile,
    dotEnvDirectory: context.cwd,
    onWarning: (warning) => excalidrawCliWarningsWrite(context, [warning]),
    skipApiKey: options.skipApiKey,
    env: context.env,
  })
  if (!config.success) return config
  const client = excalidrawClientCreate({
    baseUrl: config.data.baseUrl,
    apiKey: config.data.apiKey,
    fetch: context.fetch,
    timeoutMs: flags.timeout === undefined ? undefined : flags.timeout * 1000,
    remoteFileOrigins: flags.allowFileOrigin,
  })
  if (!client.success) return client
  return createResult({ client: client.data, config: config.data })
}
