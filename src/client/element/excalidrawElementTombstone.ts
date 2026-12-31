import { excalidrawElementRevise } from "./excalidrawElementRevise.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Marks the elements and their bound texts as removed and clears what points to them.
export function excalidrawElementTombstone(
  elements: readonly ExcalidrawStoredElement[],
  wanted: ReadonlySet<string>,
): { elements: ExcalidrawStoredElement[]; boundTextIds: string[]; changed: boolean } {
  const boundTextIds = elements.flatMap((element) => {
    const containerId = element.containerId
    const bound = element.type === "text" && typeof containerId === "string" && wanted.has(containerId)
    return bound && !element.isDeleted && !wanted.has(element.id) ? [element.id] : []
  })
  const removed = new Set([...wanted, ...boundTextIds])
  const pointsToRemoved = (id: unknown) => typeof id === "string" && removed.has(id)
  const property = (value: unknown, name: string) =>
    typeof value === "object" && value !== null ? (value as Record<string, unknown>)[name] : undefined

  let changed = false
  const result = elements.map((element) => {
    if (element.isDeleted) return element
    if (removed.has(element.id)) {
      changed = true
      return excalidrawElementRevise(element, { isDeleted: true })
    }
    const changes: Record<string, unknown> = {}
    const { boundElements } = element
    if (Array.isArray(boundElements)) {
      const kept = boundElements.filter((entry) => !pointsToRemoved(property(entry, "id")))
      if (kept.length < boundElements.length) changes.boundElements = kept
    }
    for (const key of ["startBinding", "endBinding"] as const) {
      if (pointsToRemoved(property(element[key], "elementId"))) changes[key] = null
    }
    for (const key of ["containerId", "frameId"] as const) {
      if (pointsToRemoved(element[key])) changes[key] = null
    }
    if (Object.keys(changes).length === 0) return element
    changed = true
    return excalidrawElementRevise(element, changes)
  })
  return { elements: result, boundTextIds, changed }
}
