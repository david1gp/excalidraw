import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Changes a stored element so that open editors take the change.
export function excalidrawElementRevise(
  element: ExcalidrawStoredElement,
  changes: Record<string, unknown>,
): ExcalidrawStoredElement {
  return {
    ...element,
    ...changes,
    version: (element.version ?? 0) + 1,
    versionNonce: Math.floor(Math.random() * 2 ** 31),
    updated: Date.now(),
  }
}
