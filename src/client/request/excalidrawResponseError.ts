import * as v from "valibot"
import { type ExcalidrawError } from "../error/excalidrawError.js"
import { type ExcalidrawErrorCode } from "../error/excalidrawErrorCodeSchema.js"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawClientContext } from "./excalidrawClientContext.js"
import { type ExcalidrawRequestSendOptions, type ExcalidrawResponse } from "./excalidrawRequestSend.js"

const bodySchema = v.looseObject({
  error: v.fallback(v.optional(v.string()), undefined),
  message: v.fallback(v.optional(v.string()), undefined),
  currentVersion: v.fallback(v.optional(v.number()), undefined),
})

const statusCodes: Record<number, ExcalidrawErrorCode> = {
  400: "validation",
  401: "unauthorized",
  403: "forbidden",
  404: "notFound",
  409: "conflict",
  413: "validation",
  415: "validation",
  422: "validation",
  429: "rateLimited",
}

export function excalidrawResponseError(
  context: ExcalidrawClientContext,
  request: ExcalidrawRequestSendOptions,
  response: ExcalidrawResponse,
): ExcalidrawError {
  const { op, method } = request
  const { status } = response
  const code = statusCodes[status] ?? (status >= 500 ? "server" : "invalidResponse")

  let body: v.InferOutput<typeof bodySchema> = {}
  try {
    const parsed = v.safeParse(bodySchema, JSON.parse(new TextDecoder().decode(response.body)))
    if (parsed.success) body = parsed.output
  } catch {
    // Not JSON, for example a proxy error page. The status says enough.
  }
  let serverMessage = body.message ?? body.error
  if (serverMessage !== undefined && context.apiKey !== undefined) {
    serverMessage = serverMessage.replaceAll(context.apiKey, "[redacted]")
  }

  let message = `The server answered ${status}`
  if (status >= 300 && status < 400) message += " (redirect): check the base URL"
  // Without the final dot, because more sentences may follow.
  if (serverMessage !== undefined) message += `: ${serverMessage.replace(/\.+$/, "")}`
  // A read-only key gets 401 on PUT and 403 on POST and DELETE.
  if (!request.anonymous && method !== "GET" && (status === 401 || status === 403)) {
    message += ". The API key may lack the write scope"
  }
  if (method !== "GET" && status >= 500) message += ". The change may have been applied: check before repeating it"

  return excalidrawErrorCreate(op, code, message, {
    statusCode: status,
    ...(serverMessage === undefined ? {} : { serverMessage }),
    ...(body.currentVersion === undefined ? {} : { currentVersion: body.currentVersion }),
  })
}
