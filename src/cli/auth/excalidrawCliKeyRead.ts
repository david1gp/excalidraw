import { createResult, createResultError, type PromiseResult } from "#result"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"

// From a pipe: all of stdin. On a terminal: a prompt without echo, which always leaves the terminal as it was.
export async function excalidrawCliKeyRead(context: ExcalidrawCliContext): PromiseResult<string> {
  const op = "excalidrawCliKeyRead"
  const { stdin } = context

  if (!stdin.isTTY) {
    const chunks: Buffer[] = []
    try {
      for await (const chunk of stdin) chunks.push(Buffer.from(chunk))
    } catch {
      return createResultError(op, "Unable to read the API key from stdin")
    }
    const key = Buffer.concat(chunks).toString("utf8").trim()
    if (key === "") return createResultError(op, "No API key on stdin")
    return createResult(key)
  }

  if (!stdin.setRawMode) return createResultError(op, "This terminal cannot hide input, pipe the key instead")
  context.process.stderr.write("API key (input hidden): ")
  stdin.setRawMode(true)
  let onData: ((chunk: Buffer | string) => void) | undefined
  let onEnd: (() => void) | undefined
  try {
    const key = await new Promise<string | undefined>((resolve) => {
      let typed = ""
      onData = (chunk) => {
        // Arrow keys and paste markers arrive as escape sequences, which are no part of a key.
        // eslint-disable-next-line no-control-regex -- the escape character is what is stripped
        for (const char of chunk.toString().replace(/\u001b(\[[0-9;]*[~A-Za-z])?/g, "")) {
          if (char === "\r" || char === "\n" || char === "\u0004") return resolve(typed)
          if (char === "\u0003") return resolve(undefined)
          if (char === "\u007f" || char === "\b") typed = typed.slice(0, -1)
          else if (char === "\u0015") typed = ""
          else if (char >= " ") typed += char
        }
      }
      onEnd = () => resolve(typed)
      stdin.on("data", onData)
      stdin.on("end", onEnd)
      stdin.resume()
    })
    if (key === undefined) return createResultError(op, "Cancelled")
    if (key.trim() === "") return createResultError(op, "No API key entered")
    return createResult(key.trim())
  } finally {
    stdin.setRawMode(false)
    if (onData) stdin.removeListener("data", onData)
    if (onEnd) stdin.removeListener("end", onEnd)
    stdin.pause()
    context.process.stderr.write("\n")
  }
}
