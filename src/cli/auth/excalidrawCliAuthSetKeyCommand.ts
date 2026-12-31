import { buildCommand } from "@stricli/core"
import { excalidrawApiKeyMask } from "../../config/excalidrawApiKeyMask.js"
import { excalidrawApiKeyStore } from "../../config/excalidrawApiKeyStore.js"
import { excalidrawConfigFileRead } from "../../config/excalidrawConfigFileRead.js"
import { excalidrawCredentialsRead } from "../../config/excalidrawCredentialsRead.js"
import { excalidrawDotEnvRead } from "../../config/excalidrawDotEnvRead.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"
import { excalidrawCliWarningsWrite } from "../shared/excalidrawCliWarningsWrite.js"
import { excalidrawCliKeyRead } from "./excalidrawCliKeyRead.js"

export const excalidrawCliAuthSetKeyCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: { readonly profile?: string }) {
    const config = await excalidrawConfigFileRead(this.env)
    if (!config.success) return excalidrawCliFail(this, config)
    let profile = flags.profile ?? (this.env.EXCALIDRAW_PROFILE?.trim() || undefined)
    if (profile === undefined && this.cwd !== undefined) {
      const dotEnv = await excalidrawDotEnvRead(this.cwd)
      if (!dotEnv.success) excalidrawCliWarningsWrite(this, [dotEnv.errorMessage])
      else profile = dotEnv.data.EXCALIDRAW_PROFILE?.trim() || undefined
      // Said before the key is asked for, because the directory chose where it goes.
      if (profile !== undefined && Object.hasOwn(config.data.profiles, profile)) {
        excalidrawCliWarningsWrite(this, [`The profile "${profile}" comes from .env in the current directory`])
      }
    }
    profile ??= config.data.defaultProfile
    // Checked before asking, so that nobody types a key for nothing.
    if (profile === undefined || !Object.hasOwn(config.data.profiles, profile)) {
      const name = profile !== undefined && /^[A-Za-z0-9._-]+$/.test(profile) ? profile : "default"
      return excalidrawCliFail(this, {
        errorMessage:
          `${profile === undefined ? "There is no profile yet" : `The profile "${profile}" does not exist`}. ` +
          `Create it first: excalidraw config set --profile ${name} --base-url https://excalidraw.example.com`,
      })
    }
    const key = await excalidrawCliKeyRead(this)
    if (!key.success) return excalidrawCliFail(this, { ...key, code: "input" })
    const stored = await excalidrawApiKeyStore({ profile, apiKey: key.data, env: this.env })
    if (!stored.success) return excalidrawCliFail(this, stored)
    const credentials = await excalidrawCredentialsRead(profile, this.env)
    if (!credentials.success) return excalidrawCliFail(this, credentials)
    if (this.env.EXCALIDRAW_API_KEY?.trim()) {
      excalidrawCliWarningsWrite(this, ["EXCALIDRAW_API_KEY is set and is used instead of the stored key"])
    }
    excalidrawCliJsonWrite(this, {
      profile,
      origin: credentials.data?.origin,
      apiKey: excalidrawApiKeyMask(key.data),
    })
  },
  parameters: {
    flags: {
      profile: excalidrawCliTextFlag("Profile to store the key in (default: the default profile)", "name"),
    },
  },
  docs: {
    brief: "Store an API key for a profile",
    fullDescription: [
      "Reads the API key (exd_...) from stdin when piped, else from a hidden prompt. It is never an argument.",
      "Example: excalidraw auth set-key --profile work < key.txt",
      'The profile must exist ("config set"). The key is bound to the origin of its base URL and only sent there.',
      "Create keys in the ExcaliDash web UI. A read-only key cannot change anything.",
    ].join("\n"),
  },
})
