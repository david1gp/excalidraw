import { createResult, createResultError, type Result } from "#result"

// Accepts "https://host[:port]" only. Errors never repeat the input, it may hold a password.
export function excalidrawFileOriginNormalize(origin: string): Result<string> {
  const op = "excalidrawFileOriginNormalize"
  const message = "An allowed file origin must look like https://files.example.com, without path, query or user name"
  const text = origin.trim()
  if (!URL.canParse(text)) return createResultError(op, message)
  const url = new URL(text)
  const isHttp = url.protocol === "http:" || url.protocol === "https:"
  if (!isHttp || (url.href !== url.origin && url.href !== `${url.origin}/`)) return createResultError(op, message)
  return createResult(url.origin)
}
