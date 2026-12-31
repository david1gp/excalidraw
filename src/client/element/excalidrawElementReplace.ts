import { isDeepStrictEqual } from "node:util"
import { excalidrawElementComplete } from "./excalidrawElementComplete.js"
import { excalidrawElementIndexAssign } from "./excalidrawElementIndexAssign.js"
import { excalidrawElementInherit } from "./excalidrawElementInherit.js"
import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { excalidrawElementRevise } from "./excalidrawElementRevise.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Everything but the bookkeeping of a save and the order, as it would arrive at the server.
function content(element: ExcalidrawStoredElement): unknown {
  const { version, versionNonce, updated, index, ...rest } = element
  return JSON.parse(JSON.stringify({ ...rest, isDeleted: rest.isDeleted === true }))
}

// The elements to store when a scene replaces the stored one: an open editor only takes changes with a higher
// version, and only drops elements that are marked as removed. Inputs must have ids.
export function excalidrawElementReplace(
  stored: readonly ExcalidrawStoredElement[],
  inputs: readonly ExcalidrawElementInput[],
): ExcalidrawStoredElement[] {
  const byId = new Map(stored.map((element) => [element.id, element]))
  const replaced = inputs.map((input) => {
    const existing = byId.get(input.id!)
    if (!existing) return excalidrawElementComplete(input)
    byId.delete(existing.id)
    // Both get the same defaults, so that a stored element without them does not count as changed.
    const base = excalidrawElementComplete(existing as ExcalidrawElementInput)
    const next = excalidrawElementComplete(excalidrawElementInherit(input, base))
    if (isDeepStrictEqual(content(next), content(base))) return existing
    return {
      ...next,
      version: Math.max((existing.version ?? 0) + 1, input.version ?? 0),
      versionNonce: Math.floor(Math.random() * 2 ** 31),
      updated: Date.now(),
    }
  })
  const missing = [...byId.values()].map((element) =>
    element.isDeleted ? element : excalidrawElementRevise(element, { isDeleted: true }),
  )
  return excalidrawElementIndexAssign(replaced, missing)
}
