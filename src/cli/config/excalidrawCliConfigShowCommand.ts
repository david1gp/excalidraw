import { buildCommand } from "@stricli/core"
import { excalidrawApiKeyMask } from "../../config/excalidrawApiKeyMask.js"
import { excalidrawConfigPaths } from "../../config/excalidrawConfigPaths.js"
import { excalidrawConfigResolve } from "../../config/excalidrawConfigResolve.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"

export const excalidrawCliConfigShowCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues) {
    const config = await excalidrawConfigResolve({
      ...flags,
      env: this.env,
      dotEnvDirectory: this.cwd,
      onWarning: (warning) => excalidrawCliWarningsWrite(this, [warning]),
    })
    if (!config.success) return excalidrawCliFail(this, config)
    const { apiKey, ...values } = config.data
    excalidrawCliJsonWrite(this, {
      ...values,
      apiKey: apiKey === undefined ? null : excalidrawApiKeyMask(apiKey),
      configFile: excalidrawConfigPaths(this.env).configFile,
    })
  },
  parameters: { flags: excalidrawCliConnectionFlags },
  docs: {
    brief: "Print the resolved settings and where each comes from",
    fullDescription:
      "Prints baseUrl, profile and the masked apiKey (null without one), each with its source: option, environment, envFile, dotEnv (.env in the current directory) or profile. Does not contact the server and needs no key.",
  },
})
