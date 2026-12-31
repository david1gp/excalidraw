// The line heights of Excalidraw 0.18.1 by font family number. Unknown fonts get that of the default font.
const lineHeights: Record<number, number> = { 1: 1.25, 2: 1.15, 3: 1.2, 5: 1.25, 6: 1.35, 7: 1.15, 8: 1.25, 9: 1.15 }

export function excalidrawElementLineHeight(fontFamily: unknown): number {
  return (typeof fontFamily === "number" ? lineHeights[fontFamily] : undefined) ?? 1.25
}
