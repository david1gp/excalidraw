import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "./excalidrawClientContext.js"
import { excalidrawResponseBodyRead } from "./excalidrawResponseBodyRead.js"

export type ExcalidrawRequestSendOptions = {
  readonly op: string
  readonly method: "GET" | "POST" | "PUT" | "DELETE"
  readonly url: string
  // Needs no key and never sends one.
  readonly anonymous?: boolean
  readonly body?: unknown
  readonly headers?: Record<string, string>
  // Larger response bodies are refused.
  readonly maxBytes?: number
}

export type ExcalidrawResponse = {
  readonly status: number
  readonly headers: Headers
  readonly body: Uint8Array
}

// The only place that talks to the network. The key goes to the configured origin only, and redirects are not followed.
export async function excalidrawRequestSend(
  context: ExcalidrawClientContext,
  options: ExcalidrawRequestSendOptions,
): Promise<ExcalidrawResult<ExcalidrawResponse>> {
  const { op, method, url, anonymous } = options
  if (!anonymous && context.apiKey === undefined) {
    return excalidrawErrorCreate(op, "unauthorized", "No API key: set one before calling the server")
  }
  const headers: Record<string, string> = { Accept: "application/json", ...options.headers }
  if (!anonymous && new URL(url).origin === new URL(context.baseUrl).origin) {
    headers.Authorization = `Bearer ${context.apiKey}`
  }
  if (options.body !== undefined) headers["Content-Type"] = "application/json"

  const isWrite = method !== "GET"
  const timeoutMs = isWrite ? context.writeTimeoutMs : context.readTimeoutMs
  // Without an answer nobody knows whether the server got as far as saving.
  const uncertain = isWrite ? ". The change may have been applied: check before repeating it" : ""

  try {
    const response = await context.fetch(url, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    })
    const body =
      options.maxBytes === undefined
        ? new Uint8Array(await response.arrayBuffer())
        : await excalidrawResponseBodyRead(response, options.maxBytes)
    if (body === undefined) {
      return excalidrawErrorCreate(op, "invalidResponse", `The response is larger than ${options.maxBytes} bytes`)
    }
    return createResult({ status: response.status, headers: response.headers, body })
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return excalidrawErrorCreate(op, "network", `The request timed out after ${timeoutMs} ms${uncertain}`)
    }
    let reason = error instanceof Error ? error.message : "unknown error"
    if (context.apiKey !== undefined) reason = reason.replaceAll(context.apiKey, "[redacted]")
    return excalidrawErrorCreate(op, "network", `The request failed: ${reason}${uncertain}`)
  }
}
