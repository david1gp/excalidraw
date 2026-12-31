import { describe, expect, test } from "bun:test"
import { excalidrawClientFake, fakeDrawing, fakeJson, type FakeRequest } from "./excalidrawClientFake.js"

const box = { id: "box", type: "rectangle", x: 1, y: 2, version: 4, versionNonce: 11, updated: 1 }
const label = { id: "label", type: "text", text: "Old", originalText: "Old", version: 2, width: 36, height: 25 }
const gone = { id: "gone", type: "ellipse", version: 8, isDeleted: true }

// Serves a drawing and fails the first `conflicts` writes.
const server = (conflicts = 0, elements: (read: number) => unknown[] = () => [box, label, gone]) => {
  let reads = 0
  let writes = 0
  return (request: FakeRequest) => {
    if (request.method === "GET") return fakeJson(fakeDrawing({ version: 3 + reads, elements: elements(reads++) }))
    if (writes++ < conflicts) return fakeJson({ code: "VERSION_CONFLICT", currentVersion: 99 }, 409)
    return fakeJson(fakeDrawing())
  }
}

describe("elements", () => {
  test("list hides removed elements unless asked", async () => {
    const { client } = excalidrawClientFake(server())
    const live = await client.elements.list("d1")
    const all = await client.elements.list("d1", { includeDeleted: true })
    expect(live.success && live.data.elements.map((element) => element.id)).toEqual(["box", "label"])
    expect(all.success && all.data.elements.length).toBe(3)
  })

  test("upsert merges into an existing element, raises its version and appends new ones", async () => {
    const { client, requests } = excalidrawClientFake(server())
    const result = await client.elements.upsert("d1", {
      elements: [{ id: "box", x: 50 }, { id: "label", text: "Longer text" }, { type: "diamond" }],
    })
    const body = requests[1]!.body
    expect(body).toMatchObject({ version: 3, preview: null })
    expect(body.appState).toBeUndefined()
    expect(body.elements.map((element: any) => element.type)).toEqual(["rectangle", "text", "ellipse", "diamond"])
    expect(body.elements[0]).toMatchObject({ id: "box", x: 50, y: 2, version: 5 })
    expect(body.elements[0].versionNonce).not.toBe(11)
    expect(body.elements[0].updated).toBeGreaterThan(1)
    expect(body.elements[1]).toMatchObject({ text: "Longer text", originalText: "Longer text", version: 3 })
    expect(body.elements[1].width).toBeGreaterThan(36)
    expect(body.elements[2]).toEqual({ ...gone, index: expect.any(String) })
    expect(result.success && result.data.elementIds.length).toBe(3)
  })

  test("upsert brings a removed element back", async () => {
    const { client, requests } = excalidrawClientFake(server())
    await client.elements.upsert("d1", { elements: [{ id: "gone", x: 1 }] })
    expect(requests[1]!.body.elements[2]).toMatchObject({ isDeleted: false, version: 9 })
  })

  test("upsert reads again after a conflict and writes the same ids on the new state", async () => {
    const { client, requests } = excalidrawClientFake(server(2))
    const result = await client.elements.upsert("d1", { elements: [{ type: "diamond" }] })
    expect(result.success).toBe(true)
    expect(requests.map((request) => request.method)).toEqual(["GET", "PUT", "GET", "PUT", "GET", "PUT"])
    expect(requests.map((request) => request.body?.version).filter(Boolean)).toEqual([3, 4, 5])
    const ids = requests.flatMap((request) => (request.body ? [request.body.elements.at(-1).id] : []))
    expect(new Set(ids).size).toBe(1)
  })

  test("upsert and remove give up after three retries", async () => {
    for (const run of ["upsert", "remove"] as const) {
      const { client, requests } = excalidrawClientFake(server(10))
      const result =
        run === "upsert"
          ? await client.elements.upsert("d1", { elements: [{ id: "box", x: 1 }] })
          : await client.elements.remove("d1", ["box"])
      expect(result).toMatchObject({ success: false, code: "conflict", currentVersion: 99 })
      expect(requests.filter((request) => request.method === "PUT").length).toBe(4)
    }
  })

  test("upsert of a new element without a type is refused and writes nothing", async () => {
    const { client, requests } = excalidrawClientFake(server())
    const result = await client.elements.upsert("d1", { elements: [{ id: "new", x: 1 }] })
    expect(!result.success && result.errorMessage).toContain('"new"')
    expect(requests.map((request) => request.method)).toEqual(["GET"])
  })

  test("remove keeps a tombstone with a raised version", async () => {
    const { client, requests } = excalidrawClientFake(server())
    const result = await client.elements.remove("d1", ["box"])
    expect(result.success).toBe(true)
    const body = requests[1]!.body
    expect(body).toMatchObject({ version: 3, preview: null })
    expect(body.elements[0]).toMatchObject({ id: "box", isDeleted: true, version: 5, x: 1 })
    expect(body.elements[0].versionNonce).not.toBe(11)
    expect(body.elements.slice(1)).toEqual([label, gone])
  })

  test("removing an unknown or already removed id names it and writes nothing", async () => {
    for (const id of ["missing", "gone"]) {
      const { client, requests } = excalidrawClientFake(server())
      const result = await client.elements.remove("d1", ["box", id])
      expect(result).toMatchObject({ success: false, code: "notFound" })
      expect(!result.success && result.errorMessage).toContain(`"${id}"`)
      expect(requests.length).toBe(1)
    }
  })

  test("a remove that someone else did in between succeeds without writing again", async () => {
    const { client, requests } = excalidrawClientFake(server(1, (read) => (read === 0 ? [box] : [])))
    const result = await client.elements.remove("d1", ["box"])
    expect(result.success).toBe(true)
    expect(requests.map((request) => request.method)).toEqual(["GET", "PUT", "GET"])
  })
})

describe("removing elements that others point to", () => {
  const elements = [
    { id: "box", type: "rectangle", version: 1, boundElements: [{ id: "text", type: "text" }, { id: "arrow" }] },
    { id: "text", type: "text", version: 1, containerId: "box" },
    { id: "other", type: "rectangle", version: 1, boundElements: [{ id: "arrow", type: "arrow" }] },
    {
      id: "arrow",
      type: "arrow",
      version: 1,
      startBinding: { elementId: "box" },
      endBinding: { elementId: "other" },
      boundElements: null,
    },
    { id: "frame", type: "frame", version: 1 },
    { id: "child", type: "ellipse", version: 1, frameId: "frame" },
    { id: "loose", type: "text", version: 1, containerId: null },
  ]
  const run = async (ids: string[]) => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing({ elements })))
    const result = await client.elements.remove("d1", ids)
    const sent = new Map<string, any>(requests[1]!.body.elements.map((element: any) => [element.id, element]))
    return { result, sent }
  }

  test("takes the bound text along and clears the references, raising each changed version", async () => {
    const { result, sent } = await run(["box", "frame"])
    expect(result.success && result.data).toMatchObject({ elementIds: ["box", "frame"], boundTextIds: ["text"] })
    expect(sent.get("text")).toMatchObject({ isDeleted: true, version: 2 })
    expect(sent.get("arrow")).toMatchObject({ startBinding: null, endBinding: { elementId: "other" }, version: 2 })
    expect(sent.get("child")).toMatchObject({ frameId: null, version: 2 })
    expect(sent.get("other")).toEqual(elements[2]!)
    expect(sent.get("loose")).toEqual(elements[6]!)
  })

  test("removing an arrow drops it from boundElements", async () => {
    const { result, sent } = await run(["arrow"])
    expect(result.success && result.data.boundTextIds).toEqual([])
    expect(sent.get("box")).toMatchObject({ boundElements: [{ id: "text", type: "text" }], version: 2 })
    expect(sent.get("other")).toMatchObject({ boundElements: [], version: 2 })
  })

  test("removing only a label clears it from its container", async () => {
    const { sent } = await run(["text"])
    expect(sent.get("box")).toMatchObject({ boundElements: [{ id: "arrow" }], version: 2 })
  })
})
