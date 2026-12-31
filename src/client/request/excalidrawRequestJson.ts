import * as v from "valibot"
import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "./excalidrawClientContext.js"
import { type ExcalidrawRequestSendOptions, excalidrawRequestSend } from "./excalidrawRequestSend.js"
import { excalidrawResponseError } from "./excalidrawResponseError.js"

export type ExcalidrawRequestJsonOptions = Omit<ExcalidrawRequestSendOptions, "url"> & {
  // Path below "/api".
  readonly path: string
  readonly query?: Record<string, string | number | undefined>
}

export async function excalidrawRequestJson<TSchema extends v.GenericSchema>(
  context: ExcalidrawClientContext,
  options: ExcalidrawRequestJsonOptions,
  schema: TSchema,
): Promise<ExcalidrawResult<v.InferOutput<TSchema>>> {
  const { path, query, ...rest } = options
  const search = new URLSearchParams()
  for (const [name, value] of Object.entries(query ?? {})) {
    if (value !== undefined) search.set(name, String(value))
  }
  const suffix = search.size === 0 ? "" : `?${search.toString()}`
  const request = { ...rest, url: `${context.baseUrl}/api${path}${suffix}` }

  const response = await excalidrawRequestSend(context, request)
  if (!response.success) return response
  const { status } = response.data
  if (status < 200 || status >= 300) return excalidrawResponseError(context, request, response.data)

  let json: unknown
  try {
    json = JSON.parse(new TextDecoder().decode(response.data.body))
  } catch {
    return excalidrawErrorCreate(
      options.op,
      "invalidResponse",
      "The server did not answer with JSON: check the base URL",
      { statusCode: status },
    )
  }
  const parsed = v.safeParse(schema, json)
  if (!parsed.success) {
    // Paths only: received values could hold anything.
    const paths = parsed.issues.map((issue) => v.getDotPath(issue) ?? "(root)").join(", ")
    return excalidrawErrorCreate(options.op, "invalidResponse", `Unexpected response from the server at: ${paths}`, {
      statusCode: status,
    })
  }
  return createResult(parsed.output)
}
