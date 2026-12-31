import { buildCommand } from "@stricli/core"
import { excalidrawConfigFileRead } from "../../config/excalidrawConfigFileRead.js"
import { excalidrawConfigPaths } from "../../config/excalidrawConfigPaths.js"
import { excalidrawCredentialsRead } from "../../config/excalidrawCredentialsRead.js"
import { excalidrawProfileSet } from "../../config/excalidrawProfileSet.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"

type Flags = { readonly profile: string; readonly baseUrl: string; readonly default: boolean }

export const excalidrawCliConfigSetCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags) {
    const set = await excalidrawProfileSet({
      profile: flags.profile,
      baseUrl: flags.baseUrl,
      makeDefault: flags.default,
      env: this.env,
    })
    if (!set.success) return excalidrawCliFail(this, set)
    const config = await excalidrawConfigFileRead(this.env)
    if (!config.success) return excalidrawCliFail(this, config)
    const baseUrl = config.data.profiles[flags.profile]!.baseUrl
    const credentials = await excalidrawCredentialsRead(flags.profile, this.env)
    if (credentials.success && credentials.data && credentials.data.origin !== new URL(baseUrl).origin) {
      excalidrawCliWarningsWrite(this, [
        `The stored key belongs to ${credentials.data.origin}, run "excalidraw auth set-key --profile ${flags.profile}" again`,
      ])
    }
    excalidrawCliJsonWrite(this, {
      profile: flags.profile,
      baseUrl,
      defaultProfile: config.data.defaultProfile,
      configFile: excalidrawConfigPaths(this.env).configFile,
    })
  },
  parameters: {
    flags: {
      profile: {
        kind: "parsed",
        parse: String,
        brief: "Profile to create or change: letters, digits, '.', '_', '-'",
        placeholder: "name",
      },
      baseUrl: {
        kind: "parsed",
        parse: String,
        brief: "Server site URL (http or https), with or without /api",
        placeholder: "url",
      },
      default: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Make this the default profile (the first profile is the default anyway)",
      },
    },
  },
  docs: {
    brief: "Create or change a profile",
    fullDescription:
      'Stores a server URL under a profile name. Example: excalidraw config set --profile work --base-url https://excalidraw.example.com. Then store the key with "auth set-key".',
  },
})
