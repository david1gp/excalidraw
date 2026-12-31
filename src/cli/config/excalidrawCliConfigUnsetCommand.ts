import { buildCommand } from "@stricli/core"
import { excalidrawProfileUnset } from "../../config/excalidrawProfileUnset.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"

export const excalidrawCliConfigUnsetCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: { readonly profile: string }) {
    const unset = await excalidrawProfileUnset({ profile: flags.profile, env: this.env })
    if (!unset.success) return excalidrawCliFail(this, unset)
    excalidrawCliJsonWrite(this, { profile: flags.profile, removed: true })
  },
  parameters: {
    flags: { profile: { kind: "parsed", parse: String, brief: "Profile to remove", placeholder: "name" } },
  },
  docs: {
    brief: "Remove a profile and its stored key",
    fullDescription:
      "Removes the profile from config.json and deletes its stored API key. The server is not contacted.",
  },
})
