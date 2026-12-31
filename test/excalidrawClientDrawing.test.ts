import { describe, expect, test } from "bun:test"
import { excalidrawClientFake, fakeDrawing, fakeJson } from "./excalidrawClientFake.js"

describe("delete and restore", () => {
  test("delete moves to the trash, permanent deletes", async () => {
    const { client, requests } = excalidrawClientFake((request) =>
      fakeJson(request.method === "DELETE" ? { success: true } : fakeDrawing({ collectionId: "trash" })),
    )
    await client.drawings.delete("d1")
    await client.drawings.delete("d1", { permanent: true })
    expect(requests.map((request) => [request.method, request.path, request.body])).toEqual([
      ["PUT", "/api/drawings/d1", { collectionId: "trash" }],
      ["DELETE", "/api/drawings/d1", undefined],
    ])
    expect(requests[0]!.headers.Prefer).toBe("return=minimal")
  })

  test("restore moves a trashed drawing to unfiled or a collection", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing({ collectionId: "trash" })))
    await client.drawings.restore("d1")
    await client.drawings.restore("d1", { collectionId: "c1" })
    expect(requests.filter((request) => request.method === "PUT").map((request) => request.body)).toEqual([
      { collectionId: null },
      { collectionId: "c1" },
    ])
  })

  test("restore leaves a drawing that is not in the trash where it is", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing({ collectionId: "c1" })))
    const result = await client.drawings.restore("d1")
    expect(!result.success && result.code).toBe("validation")
    expect(requests.map((request) => request.method)).toEqual(["GET"])
  })
})

describe("scene writes", () => {
  const scene = { elements: [{ type: "rectangle", x: 1 }] }

  test("replacing a scene needs a version or force, and sends nothing without", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    for (const options of [{ scene }, { scene, version: 2, force: true }, {}]) {
      const result = await client.drawings.update("d1", options)
      expect(!result.success && result.code).toBe("validation")
    }
    expect(requests).toEqual([])
  })

  test("a replace sends the given version, force the version just read, both drop the preview", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    await client.drawings.update("d1", { scene, version: 3 })
    await client.drawings.update("d1", { scene, force: true })
    const [versioned, forced] = requests.filter((request) => request.method === "PUT")
    expect(versioned!.body).toMatchObject({ version: 3, preview: null })
    expect(forced!.body.version).toBe(3)
    expect(forced!.body.preview).toBeNull()
  })

  test("renaming sends neither scene nor version nor preview", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    await client.drawings.update("d1", { name: "New", collectionId: "unfiled", version: 3 })
    expect(requests[0]!.body).toEqual({ name: "New", collectionId: null })
  })

  test("create without a scene makes an empty drawing and returns metadata only", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing({ preview: null })))
    const result = await client.drawings.create({ name: "Plan" })
    expect(requests[0]).toMatchObject({ method: "POST", path: "/api/drawings" })
    expect(requests[0]!.body).toEqual({ name: "Plan", preview: null })
    expect(result.success && Object.keys(result.data.drawing)).not.toContain("elements")
  })

  test("create fills in what the editor needs without changing given values", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    await client.drawings.create({
      scene: {
        elements: [
          { id: "r", type: "rectangle", x: 1, version: 9, seed: 5, custom: "kept" },
          { type: "text", text: "Hello\nyou", fontSize: 30 },
          { type: "text", text: "a" },
          { type: "arrow", width: 40, height: -10 },
          {
            type: "line",
            points: [
              [0, 0],
              [-5, 20],
            ],
          },
          { type: "arrow" },
        ],
      },
    })
    const [rectangle, bigText, text, arrow, line, bare] = requests[0]!.body.elements
    expect(rectangle).toMatchObject({ id: "r", version: 9, seed: 5, x: 1, custom: "kept" })
    expect(rectangle.versionNonce).toBeNumber()
    expect(rectangle.updated).toBeNumber()
    expect(rectangle.points).toBeUndefined()
    expect(bigText).toMatchObject({ version: 1, fontSize: 30, fontFamily: 5, originalText: "Hello\nyou" })
    expect(bigText.id).toBeString()
    expect(bigText.width).toBeGreaterThan(0)
    expect(text).toMatchObject({ fontSize: 20, fontFamily: 5 })
    expect(arrow).toMatchObject({
      points: [
        [0, 0],
        [40, -10],
      ],
      width: 40,
      height: -10,
    })
    expect(line).toMatchObject({
      points: [
        [0, 0],
        [-5, 20],
      ],
      width: 5,
      height: 20,
    })
    expect(bare.points).toEqual([
      [0, 0],
      [100, 0],
    ])
  })

  test("wrong field types, duplicate ids and missing types are refused before sending", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    const scenes = [
      { elements: [{ type: "rectangle", x: "1" }] },
      { elements: [{ type: "arrow", points: [[0]] }] },
      {
        elements: [
          { id: "a", type: "rectangle" },
          { id: "a", type: "ellipse" },
        ],
      },
      { elements: [{ x: 1 }] },
      { type: "excalidrawlib", elements: [] },
      { elements: [], files: { "bad id": { dataURL: "data:image/png;base64,AA==" } } },
      { elements: [], files: { f: { dataURL: "data:text/html;base64,AA==" } } },
      { elements: [], files: { f: { dataURL: "//other.example.com/x" } } },
    ]
    for (const input of scenes) {
      const result = await client.drawings.create({ scene: input })
      expect(!result.success && result.code).toBe("validation")
    }
    expect(requests).toEqual([])
  })

  test("a normal .excalidraw export is accepted with its appState", async () => {
    const appState = {
      gridSize: 20,
      gridStep: 5,
      gridModeEnabled: false,
      viewBackgroundColor: "#ffffff",
      lockedMultiSelections: {},
    }
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    const result = await client.drawings.create({
      scene: { type: "excalidraw", version: 2, source: "https://excalidraw.com", elements: [], appState, files: {} },
    })
    expect(result.success && result.data.warnings).toEqual([])
    expect(requests[0]!.body).toEqual({ elements: [], appState, files: {}, preview: null })
  })

  test("appState values the server would reject are left out with a warning", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(fakeDrawing()))
    const result = await client.drawings.create({
      scene: {
        elements: [{ id: "a", type: "rectangle", link: "example.com" }],
        appState: { gridStep: 0, zoom: 1, name: " ", gridSize: null, theme: "dark" },
      },
    })
    expect(requests[0]!.body.appState).toEqual({ gridSize: null, theme: "dark" })
    expect(result.success && result.data.warnings.length).toBe(4)
  })
})

describe("replacing a scene", () => {
  const same = { id: "same", type: "rectangle", x: 1, seed: 7, version: 4, versionNonce: 11, updated: 1 }
  const changed = { id: "changed", type: "rectangle", x: 1, seed: 8, version: 6, versionNonce: 12, updated: 1 }
  const missing = { id: "missing", type: "ellipse", seed: 9, version: 2, versionNonce: 13, updated: 1 }
  const gone = { id: "gone", type: "ellipse", seed: 10, version: 8, versionNonce: 14, updated: 1, isDeleted: true }
  const back = { id: "back", type: "diamond", seed: 11, version: 5, versionNonce: 15, updated: 1, isDeleted: true }
  const answer = () => fakeJson(fakeDrawing({ elements: [same, changed, missing, gone, back] }))

  // As in a file: other bookkeeping, and no isDeleted or seed where the user wrote none.
  const elements = [
    { id: "same", type: "rectangle", x: 1, version: 1, versionNonce: 99 },
    { id: "changed", type: "rectangle", x: 50, seed: 8, version: 6 },
    { id: "back", type: "diamond", seed: 11, version: 5 },
    { type: "rectangle", x: 3 },
  ]

  test("raises changed and revived elements, turns missing ones into tombstones, keeps the rest", async () => {
    for (const options of [{ version: 3 }, { force: true }]) {
      const { client, requests } = excalidrawClientFake(answer)
      const result = await client.drawings.update("d1", { scene: { elements }, ...options })
      expect(result.success).toBe(true)
      expect(requests.map((request) => request.method)).toEqual(["GET", "PUT"])
      expect(requests[1]!.body.version).toBe(3)
      const sent = new Map<string, any>(requests[1]!.body.elements.map((element: any) => [element.id, element]))
      expect(sent.size).toBe(6)
      expect(sent.get("same")).toEqual({ ...same, index: expect.any(String) })
      expect(sent.get("changed")).toMatchObject({ x: 50, version: 7 })
      expect(sent.get("changed").versionNonce).not.toBe(12)
      expect(sent.get("changed").updated).toBeGreaterThan(1)
      expect(sent.get("back")).toMatchObject({ version: 6 })
      expect(sent.get("back").isDeleted).toBe(false)
      expect(sent.get("missing")).toMatchObject({ isDeleted: true, version: 3 })
      expect(sent.get("gone")).toEqual({ ...gone, index: expect.any(String) })
    }
  })

  test("force reads again after a concurrent change and writes over it with higher versions and tombstones", async () => {
    let stored = fakeDrawing({ elements: [same] })
    const { client, requests } = excalidrawClientFake((request) => {
      if (request.method === "GET") return fakeJson(stored)
      // Saved by someone else between the first read and the first write.
      if (stored.version === 3)
        stored = fakeDrawing({ version: 4, elements: [{ ...same, x: 9, version: 20 }, missing] })
      if (request.body.version === stored.version) return fakeJson(stored)
      return fakeJson({ code: "VERSION_CONFLICT", currentVersion: stored.version }, 409)
    })
    const get = client.drawings.update("d1", {
      scene: { elements: [{ id: "same", type: "rectangle", x: 2 }] },
      force: true,
    })
    // Saved by someone else between the first read and the first write.
    queueMicrotask(() => (stored = fakeDrawing({ version: 4, elements: [{ ...same, x: 9, version: 20 }, missing] })))
    expect((await get).success).toBe(true)
    expect(requests.map((request) => request.method)).toEqual(["GET", "PUT", "GET", "PUT"])
    const last = requests[3]!.body
    expect(last.version).toBe(4)
    expect(last.elements[0]).toMatchObject({ id: "same", x: 2, version: 21 })
    expect(last.elements[1]).toMatchObject({ id: "missing", isDeleted: true, version: 3 })
  })

  test("force gives up after three repeats", async () => {
    const { client, requests } = excalidrawClientFake((request) =>
      request.method === "GET" ? fakeJson(fakeDrawing()) : fakeJson({ code: "VERSION_CONFLICT" }, 409),
    )
    const result = await client.drawings.update("d1", { scene: { elements: [] }, force: true })
    expect(!result.success && result.code).toBe("conflict")
    expect(requests.filter((request) => request.method === "PUT")).toHaveLength(4)
  })

  test("a given version that the drawing has passed is a conflict and writes nothing", async () => {
    const { client, requests } = excalidrawClientFake(answer)
    const result = await client.drawings.update("d1", { scene: { elements }, version: 2 })
    expect(result).toMatchObject({ success: false, code: "conflict", statusCode: 409, currentVersion: 3 })
    expect(requests.map((request) => request.method)).toEqual(["GET"])
  })
})
