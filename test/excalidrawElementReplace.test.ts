import { describe, expect, test } from "bun:test"
import { excalidrawElementComplete } from "../src/client/element/excalidrawElementComplete.js"
import { excalidrawElementIndexAssign } from "../src/client/element/excalidrawElementIndexAssign.js"
import { excalidrawElementMerge } from "../src/client/element/excalidrawElementMerge.js"
import { excalidrawElementReplace } from "../src/client/element/excalidrawElementReplace.js"

const inputs = [
  { id: "r", type: "rectangle", x: 0, y: 0, width: 10, height: 10 },
  { id: "t", type: "text", text: "Hi" },
  { id: "a", type: "arrow", width: 20, height: 0 },
  { id: "i", type: "image", fileId: "f", width: 5, height: 5 },
]
const versions = (elements: { id: string; version?: number | null }[]) =>
  elements.map((element) => [element.id, element.version])

describe("replacing with the same sparse scene", () => {
  test("twice raises no version, also after removals", () => {
    const first = excalidrawElementReplace([], [{ id: "old", type: "ellipse" }])
    const second = excalidrawElementReplace(first, inputs)
    const third = excalidrawElementReplace(second, inputs)
    expect(third).toEqual(second)
  })

  test("over stored elements without the defaults raises no version", () => {
    // As written by a version that filled in less, and without `index`.
    const stored = inputs
      .map((input) => ({ ...input, version: 3, versionNonce: 1, updated: 1, seed: 5 }))
      .map((element) => (element.type === "text" ? { ...element, width: 24, height: 25 } : element))
    const result = excalidrawElementReplace(stored, inputs)
    expect(versions(result)).toEqual(inputs.map(({ id }) => [id, 3]))
  })

  test("keeps a text size the editor measured", () => {
    const stored = excalidrawElementReplace([], inputs).map((element) =>
      element.id === "t" ? { ...element, width: 19.3, height: 25 } : element,
    )
    expect(excalidrawElementReplace(stored, inputs)).toEqual(stored)
  })
})

describe("element order keys", () => {
  const keys = (elements: { index?: unknown }[]) => elements.map((element) => element.index as string)

  test("are given in order, and only an element whose key has to change is revised", () => {
    const start = excalidrawElementIndexAssign(["a", "b", "c"].map((id) => excalidrawElementComplete({ id })))
    expect(keys(start)).toEqual([...keys(start)].sort())
    const moved = excalidrawElementIndexAssign([start[1]!, start[2]!, start[0]!])
    expect(moved.map((element) => element.id)).toEqual(["b", "c", "a"])
    expect(versions(moved)).toEqual([
      ["b", 1],
      ["c", 1],
      ["a", 2],
    ])
    // The last one to the front again: the two that stay in order keep their keys.
    const back = excalidrawElementIndexAssign([moved[2]!, moved[0]!, moved[1]!])
    expect(back.map((element) => element.version)).toEqual([3, 1, 1])
  })

  test("of new elements go around those of removed ones, and invalid keys are replaced", () => {
    const removed = excalidrawElementComplete({ id: "gone", index: "a0", isDeleted: true })
    const result = excalidrawElementIndexAssign(
      [excalidrawElementComplete({ id: "new" }), excalidrawElementComplete({ id: "bad", index: "!" })],
      [removed],
    )
    expect(new Set(keys(result)).size).toBe(3)
    expect(result.map((element) => element.id)).toEqual(["gone", "new", "bad"])
    expect(result[0]).toEqual(removed)
  })
})

describe("upsert onto an existing element", () => {
  test("does not overwrite its values with defaults", () => {
    const stored = excalidrawElementComplete({ id: "r", type: "rectangle", opacity: 30, strokeColor: "red" })
    expect(excalidrawElementMerge(stored, { id: "r", x: 4 })).toMatchObject({ x: 4, opacity: 30, strokeColor: "red" })
  })
})
