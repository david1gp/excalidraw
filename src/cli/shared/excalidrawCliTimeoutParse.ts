export function excalidrawCliTimeoutParse(input: string): number {
  const seconds = /^\d{1,5}$/.test(input) ? Number(input) : 0
  if (seconds < 1 || seconds > 86_400) throw new Error(`"${input}" is not a number of seconds from 1 to 86400`)
  return seconds
}
