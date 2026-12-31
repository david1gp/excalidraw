import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"

export function excalidrawElementLinkWarnings(elements: readonly ExcalidrawElementInput[]): string[] {
  return elements.flatMap((element) => {
    const link = element.link?.trim()
    // The server keeps only these forms.
    if (!link || /^(https?:\/\/|mailto:|\/|\.\/|\.\.\/)/i.test(link)) return []
    return [`Element "${element.id ?? "(new)"}": the server will empty its link, use an http(s) or mailto link`]
  })
}
