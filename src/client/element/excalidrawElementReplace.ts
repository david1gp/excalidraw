import { isDeepStrictEqual } from "node:util"
import { excalidrawElementComplete } from "./excalidrawElementComplete.js"
import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { excalidrawElementRevise } from "./excalidrawElementRevise.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Everything but the bookkeeping of a save, as it would arrive at the server.
function content(element: ExcalidrawStoredElement): unknown {
  const { version, versionNonce, updated, ...rest } = element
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
    // A seed the input lacks is taken over: a new random one would look like a change.
    const seed = input.seed ?? (typeof existing.seed === "number" ? existing.seed : undefined)
    const next = excalidrawElementComplete({ ...input, seed })
    if (isDeepStrictEqual(content(next), content(existing))) return existing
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
  return [...replaced, ...missing]
}
