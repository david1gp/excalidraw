import { buildCommand } from "@stricli/core"
import { excalidrawApiKeyMask } from "../../config/excalidrawApiKeyMask.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"

export const excalidrawCliAuthStatusCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: ExcalidrawCliConnectionFlagValues) {
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const { client, config } = created.data

    const health = await client.health()
    // An error with a status code still came from a server.
    const reachable = health.success || health.statusCode !== undefined
    const list = reachable ? await client.drawings.list({ limit: 1 }) : undefined
    // null: not known, because no key was tried or the answer says nothing about it.
    const keyAccepted = list?.success ? true : list?.statusCode === 401 || list?.statusCode === 403 ? false : null

    const { apiKey, ...values } = config
    excalidrawCliJsonWrite(this, {
      reachable,
      keyAccepted,
      ...values,
      apiKey: apiKey === undefined ? null : excalidrawApiKeyMask(apiKey),
      ...(keyAccepted ? { note: "The key can read. Whether it may also write is not checked" } : {}),
    })
    // The error names this check, not the request it happens to make.
    const op = "excalidrawAuthStatus"
    if (list && !list.success) return excalidrawCliFail(this, { ...list, op })
    if (!health.success) return excalidrawCliFail(this, { ...health, op })
  },
  parameters: { flags: excalidrawCliConnectionFlags },
  docs: {
    brief: "Check the server and the API key",
    fullDescription:
      "Prints reachable, keyAccepted (true, false or null if unknown), the profile, baseUrl, the masked key and the source of each. Exit code 1 unless the key was accepted. It only reads, so it cannot tell whether the key may write.",
  },
})
