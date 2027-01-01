import { excalidrawElementComplete } from "./excalidrawElementComplete.js"
import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

export function excalidrawElementRevise(
  element: ExcalidrawStoredElement,
  changes: Record<string, unknown>,
): ExcalidrawStoredElement {
  return excalidrawElementComplete({
    ...element,
    ...changes,
    version: (element.version ?? 0) + 1,
    versionNonce: Math.floor(Math.random() * 2 ** 31),
    updated: Date.now(),
  } as ExcalidrawElementInput)
}
