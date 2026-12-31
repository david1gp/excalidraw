// Only throws inside the argument parser, which turns it into a usage error.
export function excalidrawCliWholeNumberParse(input: string): number {
  if (!/^\d{1,15}$/.test(input)) throw new Error(`"${input}" is not a whole number`)
  return Number(input)
}
