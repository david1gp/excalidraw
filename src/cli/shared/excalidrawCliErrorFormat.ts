export type ExcalidrawCliErrorDetails = {
  readonly errorMessage: string
  readonly code?: string
  readonly op?: string
  readonly statusCode?: number
  readonly currentVersion?: number
}

// One line of JSON. Messages can echo arguments, so anything that looks like a key is blanked.
export function excalidrawCliErrorFormat(details: ExcalidrawCliErrorDetails): string {
  const { code = "config", errorMessage, op, statusCode, currentVersion } = details
  const message = errorMessage.replace(/exd_[A-Za-z0-9_-]+/g, "[redacted]")
  return JSON.stringify({ error: { code, message, op, statusCode, currentVersion } })
}
