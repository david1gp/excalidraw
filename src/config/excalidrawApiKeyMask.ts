// A key is "exd_<keyId>_<secret>". Only the start of the key id is shown.
export function excalidrawApiKeyMask(apiKey: string): string {
  const match = /^exd_([A-Za-z0-9_-]{16}(?=_)|[A-Za-z0-9-]{8,}(?=_))/.exec(apiKey)
  const keyId = match?.[1]
  if (keyId === undefined) return "exd_…"
  return `exd_${keyId.slice(0, 4)}…`
}
