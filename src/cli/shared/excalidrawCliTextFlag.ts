export function excalidrawCliTextFlag(brief: string, placeholder: string) {
  return { kind: "parsed", optional: true, parse: String, brief, placeholder } as const
}
