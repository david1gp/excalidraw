import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing"
import { excalidrawElementIndexKept } from "./excalidrawElementIndexKept.js"
import { excalidrawElementRevise } from "./excalidrawElementRevise.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Excalidraw orders elements by the fractional key `index`. An editor that finds one missing or out of order sets
// it itself, raises the element's version and saves the drawing.
//
// `elements` are in the wanted order, `removed` ones keep their place. Keys that fit are kept; an element whose
// key has to change is revised. Returns all of them sorted by key.
export function excalidrawElementIndexAssign(
  elements: readonly ExcalidrawStoredElement[],
  removed: readonly ExcalidrawStoredElement[] = [],
): ExcalidrawStoredElement[] {
  const isKey = (index: unknown): index is string => {
    if (typeof index !== "string" || !/^[0-9A-Za-z]+$/.test(index)) return false
    try {
      generateKeyBetween(index, null)
      return true
    } catch {
      return false
    }
  }
  const taken = new Set(removed.map((element) => element.index).filter(isKey))

  const usable = elements.map(({ index }) => (isKey(index) && !taken.has(index) ? index : undefined))
  const kept = excalidrawElementIndexKept(usable)
  const keys = usable.map((key, position) => (kept.has(position) ? key : undefined))

  const maxTaken = [...taken].sort().at(-1)
  for (let start = 0; start < keys.length; start++) {
    if (keys[start] !== undefined) continue
    let end = start
    while (end < keys.length && keys[end] === undefined) end++
    const upper = keys[end] ?? null
    let lower: string | null = keys[start - 1] ?? null
    // New elements at the end go above the removed ones.
    if (upper === null && maxTaken !== undefined && (lower === null || maxTaken > lower)) lower = maxTaken
    const generated = generateNKeysBetween(lower, upper, end - start)
    generated.forEach((key, offset) => {
      let free = key
      while (taken.has(free)) free = generateKeyBetween(free, generated[offset + 1] ?? upper)
      keys[start + offset] = free
    })
    start = end
  }

  const assigned = elements.map((element, position) => {
    const index = keys[position]!
    if (element.index === index) return element
    if (typeof element.index === "string") return excalidrawElementRevise(element, { index })
    return { ...element, index }
  })

  const unordered = removed.filter((element) => !isKey(element.index))
  const highest =
    [keys.at(-1), maxTaken]
      .filter((key) => key !== undefined)
      .sort()
      .at(-1) ?? null
  const appended = generateNKeysBetween(highest, null, unordered.length)
  const all = [
    ...assigned,
    ...removed.filter((element) => isKey(element.index)),
    ...unordered.map((element, position) => ({ ...element, index: appended[position] })),
  ]
  return all.sort((a, b) => (String(a.index) < String(b.index) ? -1 : 1))
}
