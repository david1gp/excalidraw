import { readFile } from "node:fs/promises"
import { createResult } from "#result"
import { excalidrawErrorCreate } from "../../client/error/excalidrawErrorCreate.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"

// Reads the JSON of --file, "-" is stdin. Errors never repeat the content.
export async function excalidrawCliInputRead(context: ExcalidrawCliContext, path: string) {
  const op = "excalidrawCliInputRead"
  const name = path === "-" ? "stdin" : path
  let text: string
  try {
    if (path === "-") {
      const chunks: Buffer[] = []
      for await (const chunk of context.stdin) chunks.push(Buffer.from(chunk))
      text = Buffer.concat(chunks).toString("utf8")
    } else {
      text = await readFile(path, "utf8")
    }
  } catch {
    return excalidrawErrorCreate(op, "validation", `Unable to read ${name}`)
  }
  try {
    return createResult(JSON.parse(text.replace(/^\uFEFF/, "")) as unknown)
  } catch {
    return excalidrawErrorCreate(op, "validation", `${name} does not contain valid JSON`)
  }
}
