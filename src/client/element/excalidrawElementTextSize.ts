// An estimate, good enough until the text is edited in the browser.
export function excalidrawElementTextSize(
  text: string,
  fontSize: number,
  lineHeight: number,
): { width: number; height: number } {
  const lines = text.split("\n")
  const longest = Math.max(...lines.map((line) => line.length))
  return { width: Math.ceil(longest * fontSize * 0.6), height: Math.ceil(lines.length * fontSize * lineHeight) }
}
