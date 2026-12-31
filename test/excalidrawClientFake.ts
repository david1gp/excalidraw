import { excalidrawClientCreate } from "../src/client/excalidrawClientCreate.js"

export type FakeRequest = {
  method: string
  url: string
  path: string
  query: Record<string, string>
  headers: Record<string, string>
  body: any
  redirect?: string
}

export const fakeKey = "exd_testKeyId000000_testSecret"
export const fakeSite = "https://excalidraw.example.com"

export const fakeDrawing = (fields: Record<string, unknown> = {}) => ({
  id: "d1",
  name: "Plan",
  collectionId: null,
  version: 3,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  elements: [],
  appState: {},
  files: {},
  ...fields,
})

export const fakeJson = (body: unknown, status = 200) => Response.json(body, { status })

// A client whose requests are recorded and answered by `answer`, without a network.
export function excalidrawClientFake(
  answer: (request: FakeRequest, index: number) => Response | Promise<Response>,
  options: { apiKey?: string | null; baseUrl?: string; timeoutMs?: number } = {},
) {
  const requests: FakeRequest[] = []
  const created = excalidrawClientCreate({
    baseUrl: options.baseUrl ?? fakeSite,
    apiKey: options.apiKey === null ? undefined : (options.apiKey ?? fakeKey),
    timeoutMs: options.timeoutMs,
    fetch: async (url, init) => {
      const parsed = new URL(url)
      const request: FakeRequest = {
        method: init.method ?? "GET",
        url,
        path: parsed.pathname,
        query: Object.fromEntries(parsed.searchParams),
        headers: init.headers as Record<string, string>,
        body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
        redirect: init.redirect,
      }
      requests.push(request)
      return answer(request, requests.length - 1)
    },
  })
  if (!created.success) throw new Error(created.errorMessage)
  return { client: created.data, requests }
}
