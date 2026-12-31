import { describe, expect, test } from "bun:test"
import { excalidrawClientCreate } from "../src/index.js"
import { excalidrawClientFake, fakeDrawing, fakeJson, fakeKey, fakeSite } from "./excalidrawClientFake.js"

const emptyList = { drawings: [], totalCount: 0, limit: 50, offset: 0 }

describe("requests", () => {
  test("carry the Bearer key and neither Origin nor Referer", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(emptyList), { baseUrl: `${fakeSite}/sub/api/` })
    const result = await client.drawings.list({
      search: "a b",
      collectionId: "unfiled",
      sortField: "name",
      sortDirection: "asc",
      limit: 10,
      offset: 20,
    })
    expect(result.success).toBe(true)
    expect(requests[0]).toMatchObject({
      method: "GET",
      path: "/sub/api/drawings",
      query: {
        search: "a b",
        collectionId: "null",
        sortField: "name",
        sortDirection: "asc",
        limit: "10",
        offset: "20",
      },
      redirect: "manual",
    })
    expect(requests[0]!.headers).toEqual({ Accept: "application/json", Authorization: `Bearer ${fakeKey}` })
  })

  test("health needs no key and never sends one", async () => {
    for (const apiKey of [null, fakeKey]) {
      const { client, requests } = excalidrawClientFake(() => fakeJson({ status: "ok", database: "ok" }), { apiKey })
      const result = await client.health()
      expect(result.success && result.data.status).toBe("ok")
      expect(requests[0]!.path).toBe("/api/health")
      expect(requests[0]!.headers.Authorization).toBeUndefined()
    }
  })

  test("without a key every other operation fails and sends nothing", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson({}), { apiKey: null })
    const scene = { elements: [{ type: "rectangle" }] }
    const results = [
      await client.drawings.list(),
      await client.drawings.listAll(),
      await client.drawings.get("d1"),
      await client.drawings.create({ scene }),
      await client.drawings.update("d1", { name: "x" }),
      await client.drawings.delete("d1"),
      await client.drawings.delete("d1", { permanent: true }),
      await client.drawings.restore("d1"),
      await client.drawings.duplicate("d1"),
      await client.drawings.export("d1"),
      await client.elements.list("d1"),
      await client.elements.upsert("d1", scene),
      await client.elements.remove("d1", ["a"]),
      await client.collections.list(),
      await client.collections.create("x"),
      await client.collections.rename("c1", "x"),
      await client.collections.delete("c1"),
      await client.files.get("d1", "f1"),
    ]
    expect(results.map((result): string => (result.success ? "sent" : result.code))).toEqual(
      results.map((): string => "unauthorized"),
    )
    expect(requests).toEqual([])
  })

  test("ids that would change the path are refused", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson({}))
    for (const id of ["..", "a/b", "a?b", ""]) {
      const result = await client.drawings.delete(id, { permanent: true })
      expect(!result.success && result.code).toBe("validation")
    }
    expect(requests).toEqual([])
  })

  test("a bad base URL or key is refused without repeating the key", () => {
    const badUrl = excalidrawClientCreate({ baseUrl: "nope" })
    expect(!badUrl.success && badUrl.code).toBe("validation")
    const badKey = excalidrawClientCreate({ baseUrl: fakeSite, apiKey: `${fakeKey}\n` })
    expect(badKey.success).toBe(false)
    expect(JSON.stringify(badKey)).not.toContain("testSecret")
  })

  test("collections and files use their routes", async () => {
    const { client, requests } = excalidrawClientFake((request) => {
      if (request.path === "/api/collections" && request.method === "GET") {
        return fakeJson([{ id: "trash", name: "Trash", extra: 1 }])
      }
      if (request.path.startsWith("/api/files/")) {
        return new Response("abc", { headers: { "Content-Type": "image/png" } })
      }
      if (request.method === "DELETE") return fakeJson({ success: true })
      return fakeJson({ id: "c1", name: request.body.name })
    })
    const list = await client.collections.list()
    expect(list.success && list.data[0]!.id).toBe("trash")
    await client.collections.create("A")
    await client.collections.rename("c1", "B")
    await client.collections.delete("c1")
    const file = await client.files.get("d1", "f1")
    expect(file.success && [file.data.mimeType, new TextDecoder().decode(file.data.bytes)]).toEqual([
      "image/png",
      "abc",
    ])
    expect(requests.map((request) => [request.method, request.path, request.body])).toEqual([
      ["GET", "/api/collections", undefined],
      ["POST", "/api/collections", { name: "A" }],
      ["PUT", "/api/collections/c1", { name: "B" }],
      ["DELETE", "/api/collections/c1", undefined],
      ["GET", "/api/files/d1/f1", undefined],
    ])
  })

  test("listAll walks all pages of 200", async () => {
    const all = Array.from({ length: 450 }, (_, index) => fakeDrawing({ id: `d${index}` }))
    const { client, requests } = excalidrawClientFake((request) => {
      const offset = Number(request.query.offset)
      return fakeJson({ drawings: all.slice(offset, offset + 200), totalCount: all.length })
    })
    const result = await client.drawings.listAll({ collectionId: "trash" })
    expect(result.success && result.data.drawings.length).toBe(450)
    expect(requests.map((request) => request.query)).toEqual(
      ["0", "200", "400"].map((offset) => ({ collectionId: "trash", limit: "200", offset })),
    )
  })

  test("limit and offset outside the server's range are refused", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(emptyList))
    for (const options of [{ limit: 0 }, { limit: 201 }, { offset: -1 }]) {
      expect((await client.drawings.list(options)).success).toBe(false)
    }
    expect(requests).toEqual([])
  })

  test("unknown sort values are refused by list and listAll before any request", async () => {
    const { client, requests } = excalidrawClientFake(() => fakeJson(emptyList))
    for (const list of [client.drawings.list, client.drawings.listAll]) {
      for (const options of [{ sortField: "size" }, { sortDirection: "up" }]) {
        expect(await list(options as any)).toMatchObject({ success: false, code: "validation" })
      }
    }
    expect(requests).toEqual([])
  })
})

describe("errors", () => {
  test.each([
    [400, "validation"],
    [401, "unauthorized"],
    [403, "forbidden"],
    [404, "notFound"],
    [409, "conflict"],
    [429, "rateLimited"],
    [500, "server"],
    [302, "invalidResponse"],
  ] as const)("status %i becomes %s with status and server message", async (status, code) => {
    const { client } = excalidrawClientFake(() => fakeJson({ error: "Short", message: "Long text" }, status))
    const result = await client.drawings.get("d1")
    expect(result).toMatchObject({ success: false, code, statusCode: status, serverMessage: "Long text" })
  })

  test("a conflict carries the current version", async () => {
    // Someone else saves between the read and the write.
    const { client } = excalidrawClientFake((request) =>
      request.method === "GET"
        ? fakeJson(fakeDrawing())
        : fakeJson({ code: "VERSION_CONFLICT", currentVersion: 7 }, 409),
    )
    const result = await client.drawings.update("d1", { scene: { elements: [] }, version: 3 })
    expect(result).toMatchObject({ code: "conflict", currentVersion: 7 })
  })

  test("a refused write names the missing write scope, a refused read does not", async () => {
    for (const status of [401, 403]) {
      const { client } = excalidrawClientFake(() => fakeJson({ message: "Invalid or expired token" }, status))
      for (const result of [await client.drawings.update("d1", { name: "x" }), await client.collections.create("x")]) {
        expect(!result.success && result.errorMessage).toContain("write scope")
      }
      const read = await client.collections.list()
      expect(!read.success && read.errorMessage).not.toContain("write scope")
    }
  })

  test("a 5xx answer to a write says it may have been applied, to a read it does not", async () => {
    const { client } = excalidrawClientFake(() => fakeJson({ error: "Broken." }, 502))
    for (const result of [await client.drawings.create(), await client.drawings.delete("d1", { permanent: true })]) {
      expect(!result.success && result.errorMessage).toBe(
        "The server answered 502: Broken. The change may have been applied: check before repeating it",
      )
    }
    const read = await client.collections.list()
    expect(!read.success && read.errorMessage).toBe("The server answered 502: Broken")
  })

  test("a server message ending in a dot does not produce two dots", async () => {
    const { client } = excalidrawClientFake(() => fakeJson({ error: "Refused." }, 403))
    const result = await client.drawings.create()
    expect(!result.success && result.errorMessage).toBe(
      "The server answered 403: Refused. The API key may lack the write scope",
    )
  })

  test("a network failure and a timeout are results", async () => {
    const failing = excalidrawClientFake(() => {
      throw new Error(`connect failed for Bearer ${fakeKey}`)
    })
    const failed = await failing.client.drawings.list()
    expect(failed).toMatchObject({ success: false, code: "network" })
    expect(JSON.stringify(failed)).not.toContain("testSecret")

    const timingOut = excalidrawClientFake(() => {
      throw new DOMException("timed out", "TimeoutError")
    })
    const timedOut = await timingOut.client.health()
    expect(!timedOut.success && timedOut.errorMessage).toContain("timed out")
  })

  test("only a write that got no answer warns that it may have been applied", async () => {
    for (const error of [new DOMException("timed out", "TimeoutError"), new Error("socket closed")]) {
      const { client } = excalidrawClientFake(() => {
        throw error
      })
      const write = await client.drawings.create()
      expect(!write.success && write.errorMessage).toContain("may have been applied: check before repeating")
      const read = await client.drawings.list()
      expect(!read.success && read.errorMessage).not.toContain("may have been applied")
    }
  })

  test("writes wait longer than reads, and timeoutMs sets both", async () => {
    for (const [timeoutMs, expected] of [
      [undefined, ["30000 ms", "300000 ms"]],
      [5000, ["5000 ms", "5000 ms"]],
    ] as const) {
      const { client } = excalidrawClientFake(
        () => {
          throw new DOMException("timed out", "TimeoutError")
        },
        { timeoutMs },
      )
      const results = [await client.drawings.list(), await client.drawings.create()]
      for (const [index, result] of results.entries()) {
        expect(!result.success && result.errorMessage).toContain(expected[index]!)
      }
    }
  })

  test("an answer that is not JSON or has another shape is an invalid response", async () => {
    for (const answer of [() => new Response("<html>"), () => fakeJson({ drawings: "no" })]) {
      const { client } = excalidrawClientFake(answer)
      const result = await client.drawings.list()
      expect(result).toMatchObject({ success: false, code: "invalidResponse", statusCode: 200 })
    }
  })

  test("a server message that repeats the key is redacted", async () => {
    const { client } = excalidrawClientFake(() => fakeJson({ message: `bad token ${fakeKey}` }, 401))
    const result = await client.drawings.list()
    expect(JSON.stringify(result)).not.toContain("testSecret")
    expect(!result.success && result.serverMessage).toBe("bad token [redacted]")
  })
})
