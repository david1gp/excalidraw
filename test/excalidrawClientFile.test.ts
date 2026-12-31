import { describe, expect, test } from "bun:test"
import { excalidrawClientCreate } from "../src/client/excalidrawClientCreate.js"
import {
  excalidrawClientFake,
  fakeDrawing,
  fakeJson,
  fakeKey,
  fakeSite,
  type FakeRequest,
} from "./excalidrawClientFake.js"

const png = "data:image/png;base64,YWJj"
const elements = [
  { id: "img", type: "image", fileId: "f1" },
  { id: "old", type: "image", fileId: "f2", isDeleted: true },
]
const files = {
  f1: { id: "f1", mimeType: "image/png", dataURL: "/api/files/d1/f1", created: 1 },
  f2: { id: "f2", mimeType: "image/png", dataURL: "/api/files/d1/f2", created: 1 },
  unused: { id: "unused", mimeType: "image/png", dataURL: "/api/files/d1/unused" },
}
const image = () => new Response("abc", { headers: { "Content-Type": "image/png" } })

const server =
  (file: (request: FakeRequest) => Response = image) =>
  (request: FakeRequest) => {
    if (request.url.includes("/api/files/") || !request.url.startsWith(fakeSite)) return file(request)
    if (request.method === "GET") {
      return fakeJson(fakeDrawing({ elements, files, collectionId: "c1", appState: { collaborators: {}, a: 1 } }))
    }
    return fakeJson(fakeDrawing({ id: "d2", name: request.body.name }))
  }

describe("export and duplicate", () => {
  test("export embeds the referenced images of the live elements", async () => {
    const { client, requests } = excalidrawClientFake(server())
    const result = await client.drawings.export("d1")
    expect(result.success && result.data.file).toEqual({
      type: "excalidraw",
      version: 2,
      source: fakeSite,
      elements: [elements[0]!],
      appState: { a: 1 },
      files: { f1: { id: "f1", mimeType: "image/png", dataURL: png, created: 1 } },
    })
    expect(requests.map((request) => request.path)).toEqual(["/api/drawings/d1", "/api/files/d1/f1"])
  })

  test("export with removed elements includes their images", async () => {
    const { client } = excalidrawClientFake(server())
    const result = await client.drawings.export("d1", { includeDeleted: true })
    expect(result.success && Object.keys(result.data.file.files)).toEqual(["f1", "f2"])
  })

  test("duplicate creates a copy with its own image data and leaves the original alone", async () => {
    const { client, requests } = excalidrawClientFake(server())
    const result = await client.drawings.duplicate("d1")
    expect(result.success && result.data.drawing.id).toBe("d2")
    const writes = requests.filter((request) => request.method !== "GET")
    expect(writes.map((request) => [request.method, request.path])).toEqual([["POST", "/api/drawings"]])
    expect(writes[0]!.body).toMatchObject({ name: "Plan (Copy)", collectionId: "c1", preview: null })
    expect(writes[0]!.body.files.f1.dataURL).toBe(png)
    expect(JSON.stringify(writes[0]!.body)).not.toContain("/api/files/")
  })

  test("a copy of a drawing in the trash is unfiled unless a collection is given", async () => {
    const { client, requests } = excalidrawClientFake((request) =>
      fakeJson(fakeDrawing({ collectionId: "trash", name: request.body?.name ?? "Plan" })),
    )
    await client.drawings.duplicate("d1")
    await client.drawings.duplicate("d1", { collectionId: "c2" })
    const writes = requests.filter((request) => request.method === "POST")
    expect(writes.map((request) => request.body.collectionId)).toEqual([null, "c2"])
  })

  test("a failed image download stops the copy", async () => {
    const { client, requests } = excalidrawClientFake(server(() => fakeJson({ error: "File not found" }, 404)))
    const result = await client.drawings.duplicate("d1")
    expect(!result.success && result.code).toBe("notFound")
    expect(requests.some((request) => request.method === "POST")).toBe(false)
  })

  test("a replaced scene downloads another drawing's images and keeps its own references", async () => {
    const { client, requests } = excalidrawClientFake(server())
    await client.drawings.update("d2", {
      version: 3,
      scene: {
        elements: [],
        files: { f1: { dataURL: "/api/files/d1/f1" }, mine: { dataURL: "/api/files/d2/mine" } },
      },
    })
    const sent = requests.at(-1)!.body.files
    expect(sent.f1.dataURL).toBe(png)
    expect(sent.mine.dataURL).toBe("/api/files/d2/mine")
    expect(requests.map((request) => request.path)).toEqual([
      "/api/files/d1/f1",
      "/api/drawings/d2",
      "/api/drawings/d2",
    ])
  })
})

describe("the key stays with its server", () => {
  const storage = "https://storage.example.net/bucket/f1?signature=x"

  test("a redirect to another origin is followed without the key", async () => {
    const { client, requests } = excalidrawClientFake((request) =>
      request.url.startsWith(fakeSite) ? new Response(null, { status: 302, headers: { Location: storage } }) : image(),
    )
    const result = await client.files.get("d1", "f1")
    expect(result.success).toBe(true)
    expect(requests.map((request) => [request.url, request.headers.Authorization])).toEqual([
      [`${fakeSite}/api/files/d1/f1`, `Bearer ${fakeKey}`],
      [storage, undefined],
    ])
  })

  test("a failing storage host produces an error without the key", async () => {
    const { client } = excalidrawClientFake((request) =>
      request.url.startsWith(fakeSite)
        ? new Response(null, { status: 302, headers: { Location: storage } })
        : fakeJson({ message: `denied for Bearer ${fakeKey}` }, 403),
    )
    const result = await client.files.get("d1", "f1")
    expect(!result.success && result.code).toBe("forbidden")
    expect(!result.success && result.serverMessage).toBe("denied for Bearer [redacted]")
    expect(JSON.stringify(result)).not.toContain("testSecret")
  })

  test("endless redirects end in an error", async () => {
    const { client, requests } = excalidrawClientFake(
      () => new Response(null, { status: 302, headers: { Location: storage } }),
    )
    const result = await client.files.get("d1", "f1")
    expect(!result.success && result.code).toBe("invalidResponse")
    expect(requests.length).toBe(5)
  })
})

describe("file references in scenes", () => {
  const foreign = [
    "http://169.254.169.254/latest/meta-data/iam",
    "http://127.0.0.1:8080/admin",
    "http://localhost/admin",
    "https://files.example.net/a.png",
    `${fakeSite}/api/drawings`,
    `${fakeSite}/api/files/../drawings`,
    "/api/files/../drawings",
    "/api/files/d1/%2e%2e/%2e%2e/drawings",
    "/api/files/d1%2F..%2F..%2Fdrawings/x",
    "/api/files/d1/f1/extra",
    "/api/files/d1/f1?next=/api/drawings",
    `https://user:password@${new URL(fakeSite).host}/api/files/d1/f1`,
    "http://excalidraw.example.com/api/files/d1/f1",
  ]
  const scene = (dataURL: string) => ({
    elements: [{ type: "image", fileId: "f1" }],
    files: { f1: { dataURL, mimeType: "image/png" } },
  })

  test.each(foreign)("%s is refused in an input file and nothing is requested", async (reference) => {
    const { client, requests } = excalidrawClientFake(() => image())
    const results = [
      await client.drawings.create({ scene: scene(reference) }),
      await client.drawings.update("d2", { scene: scene(reference), force: true }),
      await client.elements.upsert("d2", scene(reference)),
    ]
    for (const result of results) {
      expect(!result.success && result.code).toBe("validation")
      expect(!result.success && result.errorMessage).toContain('"f1"')
      expect(!result.success && result.errorMessage).toContain("--allow-file-origin")
      expect(!result.success && result.errorMessage).toContain(new URL(reference, fakeSite).origin)
    }
    expect(requests).toEqual([])
  })

  const stored = (dataURL: string) => () =>
    fakeJson(fakeDrawing({ elements: [elements[0]!], files: { f1: { dataURL, mimeType: "image/png" } } }))

  test("export of a stored foreign reference warns and leaves the image out", async () => {
    const { client, requests } = excalidrawClientFake(stored("http://169.254.169.254/latest?token=abc"))
    const result = await client.drawings.export("d1")
    expect(result.success && result.data.file.files).toEqual({})
    expect(result.success && result.data.warnings).toEqual([expect.stringContaining("http://169.254.169.254")])
    expect(JSON.stringify(result.success && result.data.warnings)).not.toContain("abc")
    expect(requests).toHaveLength(1)
  })

  test("duplicate of a stored foreign reference fails and creates nothing", async () => {
    const { client, requests } = excalidrawClientFake(stored(`${fakeSite}/api/drawings`))
    const result = await client.drawings.duplicate("d1")
    expect(!result.success && result.errorMessage).toContain("not a file of this server")
    expect(requests.map((request) => request.method)).toEqual(["GET"])
  })

  test("an absolute URL of the server's own file gets the key, also below a base path", async () => {
    const base = `${fakeSite}/draw`
    const { client, requests } = excalidrawClientFake(
      (request) => (request.path.includes("/files/") ? image() : fakeJson(fakeDrawing())),
      { baseUrl: base },
    )
    await client.drawings.create({ scene: scene(`${base}/api/files/d1/f1`) })
    await client.drawings.create({ scene: scene("/api/files/d1/f1") })
    const downloads = requests.filter((request) => request.method === "GET")
    expect(downloads.map((request) => [request.url, request.headers.Authorization])).toEqual(
      Array(2).fill([`${base}/api/files/d1/f1`, `Bearer ${fakeKey}`]),
    )
    const outside = await client.drawings.create({ scene: scene(`${fakeSite}/api/files/d1/f1`) })
    expect(outside.success).toBe(false)
  })

  const cdn = "https://cdn.example.net"
  const allowed = (answer: (request: FakeRequest) => Response) => {
    const requests: FakeRequest[] = []
    const client = excalidrawClientCreate({
      baseUrl: fakeSite,
      apiKey: fakeKey,
      remoteFileOrigins: [`${cdn}/`],
      fetch: async (url, init) => {
        const request = { url, method: init.method, headers: init.headers } as FakeRequest
        requests.push(request)
        return url.startsWith(cdn) ? answer(request) : fakeJson(fakeDrawing())
      },
    })
    if (!client.success) throw new Error(client.errorMessage)
    return { client: client.data, requests }
  }

  test("an allowed origin is downloaded without the key", async () => {
    const { client, requests } = allowed(() => image())
    const result = await client.drawings.create({ scene: scene(`${cdn}/a.png`) })
    expect(result.success).toBe(true)
    expect(requests[0]!.url).toBe(`${cdn}/a.png`)
    expect(requests[0]!.headers.Authorization).toBeUndefined()
  })

  test("an allowed origin cannot redirect to one that is not allowed", async () => {
    for (const target of ["http://169.254.169.254/x", `${fakeSite}/api/drawings`]) {
      const { client, requests } = allowed(() => new Response(null, { status: 302, headers: { Location: target } }))
      const result = await client.drawings.create({ scene: scene(`${cdn}/a.png`) })
      expect(!result.success && result.errorMessage).toContain(new URL(target).origin)
      expect(requests).toHaveLength(1)
    }
  })

  test("an allowed origin that is not an origin is refused", () => {
    for (const origin of ["cdn.example.net", `${cdn}/path`, "ftp://cdn.example.net", "https://a:b@cdn.example.net"]) {
      const result = excalidrawClientCreate({ baseUrl: fakeSite, remoteFileOrigins: [origin] })
      expect(!result.success && result.code).toBe("validation")
    }
  })

  test("a JSON answer is refused although the input calls it an image", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson({ secret: "x" }))
    const result = await client.drawings.create({ scene: scene("/api/files/d1/f1") })
    expect(!result.success && result.code).toBe("invalidResponse")
    expect(requests).toHaveLength(1)
  })

  test("the type of the response replaces the type in the input", async () => {
    const { client, requests } = excalidrawClientFake((request) =>
      request.path.includes("/files/")
        ? new Response("abc", { headers: { "Content-Type": "image/webp" } })
        : fakeJson(fakeDrawing()),
    )
    await client.drawings.create({ scene: scene("/api/files/d1/f1") })
    expect(requests[1]!.body.files.f1).toMatchObject({
      mimeType: "image/webp",
      dataURL: "data:image/webp;base64,YWJj",
    })
  })

  test("a body over 100 MB is stopped while reading, and by its announced length", async () => {
    const chunk = new Uint8Array(1024 * 1024)
    let sent = 0
    let cancelled = false
    const endless = () =>
      new ReadableStream({
        pull: (controller) => {
          sent++
          controller.enqueue(chunk)
        },
        cancel: () => {
          cancelled = true
        },
      })
    for (const headers of [{}, { "Content-Length": String(101 * chunk.length) }]) {
      sent = 0
      cancelled = false
      const { client } = excalidrawClientFake(
        () => new Response(endless(), { headers: { "Content-Type": "image/png", ...headers } }),
      )
      const result = await client.files.get("d1", "f1")
      expect(!result.success && result.errorMessage).toContain("larger than")
      expect(cancelled).toBe(true)
      expect(sent).toBeLessThan(105)
    }
  })
})
