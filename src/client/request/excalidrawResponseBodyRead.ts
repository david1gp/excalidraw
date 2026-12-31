// Reads the body as a stream and stops at the limit: undefined means the body is larger.
export async function excalidrawResponseBodyRead(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array | undefined> {
  const reader = response.body?.getReader()
  if (!reader) return new Uint8Array()
  const chunks: Uint8Array[] = []
  let size = 0
  let tooLarge = Number(response.headers.get("content-length")) > maxBytes
  while (!tooLarge) {
    const { done, value } = await reader.read()
    if (done) return Buffer.concat(chunks)
    size += value.byteLength
    tooLarge = size > maxBytes
    chunks.push(value)
  }
  await reader.cancel()
  return undefined
}
