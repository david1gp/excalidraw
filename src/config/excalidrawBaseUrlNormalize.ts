import { createResult, createResultError, type Result } from "#result"

// Returns the site URL without a trailing slash or "/api". Errors never repeat the input, it may hold a password.
export function excalidrawBaseUrlNormalize(baseUrl: string): Result<string> {
  const op = "excalidrawBaseUrlNormalize"
  const text = baseUrl.trim()
  if (!URL.canParse(text)) return createResultError(op, "The base URL is not a valid URL")

  const url = new URL(text)
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return createResultError(op, "The base URL must use http or https")
  }
  if (url.username !== "" || url.password !== "") {
    return createResultError(op, "The base URL must not contain a user name or password")
  }
  if (text.includes("?") || text.includes("#")) {
    return createResultError(op, "The base URL must not contain a query or fragment")
  }

  const path = url.pathname
    .replace(/\/+$/, "")
    .replace(/\/api$/, "")
    .replace(/\/+$/, "")
  return createResult(`${url.origin}${path}`)
}
