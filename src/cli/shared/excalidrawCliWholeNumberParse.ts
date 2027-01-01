export function excalidrawCliWholeNumberParse(input: string): number {
  if (!/^\d{1,15}$/.test(input)) throw new Error(`"${input}" is not a whole number`)
  return Number(input)
}
