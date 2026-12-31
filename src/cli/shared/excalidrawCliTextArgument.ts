export function excalidrawCliTextArgument(brief: string, placeholder: string) {
  return { parse: String, brief, placeholder } as const
}
