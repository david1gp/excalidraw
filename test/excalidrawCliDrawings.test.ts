import { afterEach, expect, test } from "bun:test"
import { readFile, readdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { excalidrawCliFake } from "./excalidrawCliFake.js"
import { fakeDrawing, fakeJson, fakeSite } from "./excalidrawClientFake.js"

let fake: Awaited<ReturnType<typeof excalidrawCliFake>>
afterEach(() => fake.remove())

const scene = JSON.stringify({ elements: [{ id: "a", type: "rectangle", x: 0, y: 0 }] })

test("list passes its flags on and prints summaries with totalCount", async () => {
  fake = await excalidrawCliFake(() => fakeJson({ drawings: [], totalCount: 7 }))
  const flags = "--search plan --collection unfiled --sort name --direction asc --limit 5 --offset 2"
  const result = await fake.cli(["drawings", "list", ...flags.split(" ")])
  expect(result.json().totalCount).toBe(7)
  expect(fake.requests[0]!.query).toEqual({
    search: "plan",
    collectionId: "null",
    sortField: "name",
    sortDirection: "asc",
    limit: "5",
    offset: "2",
  })
})

test("list --all fetches every page and cannot be combined with --limit or --offset", async () => {
  fake = await excalidrawCliFake(() => fakeJson({ drawings: [], totalCount: 0 }))
  expect((await fake.cli(["drawings", "list", "--all"])).json()).toEqual({ drawings: [], totalCount: 0 })
  for (const flag of ["--limit", "--offset"]) {
    const result = await fake.cli(["drawings", "list", "--all", flag, "1"])
    expect([result.code, result.error.code]).toEqual([1, "usage"])
  }
  expect(fake.requests).toHaveLength(1)
})

test("get prints the drawing, and a missing one is a notFound error with its status", async () => {
  fake = await excalidrawCliFake((request) =>
    request.path.endsWith("/d1") ? fakeJson(fakeDrawing()) : fakeJson({ error: "Drawing not found" }, 404),
  )
  expect((await fake.cli(["drawings", "get", "d1"])).json().version).toBe(3)
  const missing = await fake.cli(["drawings", "get", "d2"])
  expect([missing.code, missing.stdout, missing.error.code, missing.error.statusCode]).toEqual([1, "", "notFound", 404])
})

test("create without a file makes an empty drawing, with a file or stdin it sends the scene and warns about links", async () => {
  fake = await excalidrawCliFake(() => fakeJson(fakeDrawing()))
  await fake.cli(["drawings", "create", "--name", "Plan", "--collection", "c1"])
  expect(fake.requests[0]!.body).toEqual({ name: "Plan", collectionId: "c1", preview: null })

  const path = join(fake.directory, "scene.excalidraw")
  await writeFile(path, scene)
  expect((await fake.cli(["drawings", "create", "--file", path])).json()).toMatchObject({
    id: "d1",
    url: `${fakeSite}/editor/d1`,
  })

  const input = JSON.stringify({ elements: [{ type: "rectangle", link: "ftp://x" }] })
  const piped = await fake.cli(["drawings", "create", "--file", "-"], { stdin: input })
  expect(piped.code).toBe(0)
  expect(piped.warnings).toHaveLength(1)
  expect(fake.requests[2]!.body.elements[0].type).toBe("rectangle")
})

test("a file that is missing or no JSON is an error without its content", async () => {
  fake = await excalidrawCliFake()
  const bad = await fake.cli(["drawings", "create", "--file", "-"], { stdin: "secret text" })
  expect([bad.code, bad.error.code]).toEqual([1, "validation"])
  expect(bad.stderr).not.toContain("secret text")
  expect((await fake.cli(["drawings", "create", "--file", join(fake.directory, "none")])).code).toBe(1)
  expect(fake.requests).toEqual([])
})

test("update refuses a scene without --version or --force and empty updates before any request", async () => {
  fake = await excalidrawCliFake()
  for (const flags of [
    [],
    ["--file", "-"],
    ["--file", "-", "--version", "2", "--force"],
    ["--name", "x", "--version", "2"],
    ["--force"],
  ]) {
    const result = await fake.cli(["drawings", "update", "d1", ...flags], { stdin: scene })
    expect([result.code, result.error.code]).toEqual([1, "usage"])
  }
  expect(fake.requests).toEqual([])
})

test("update sends the given version, the current one with --force, and renames without one", async () => {
  fake = await excalidrawCliFake(() => fakeJson(fakeDrawing()))
  await fake.cli(["drawings", "update", "d1", "--file", "-", "--version", "3"], { stdin: scene })
  await fake.cli(["drawings", "update", "d1", "--file", "-", "--force"], { stdin: scene })
  await fake.cli(["drawings", "update", "d1", "--name", "New", "--collection", "unfiled"])
  const writes = fake.requests.filter((request) => request.method === "PUT")
  expect(writes.map((request) => request.body.version)).toEqual([3, 3, undefined])
  expect(writes[2]!.body).toEqual({ name: "New", collectionId: null })
})

test("a version conflict reports currentVersion and how to continue", async () => {
  fake = await excalidrawCliFake((request) =>
    request.method === "GET"
      ? fakeJson(fakeDrawing())
      : fakeJson({ code: "VERSION_CONFLICT", message: "Drawing has changed.", currentVersion: 9 }, 409),
  )
  const result = await fake.cli(["drawings", "update", "d1", "--file", "-", "--version", "3"], { stdin: scene })
  expect(result.code).toBe(1)
  expect(result.error).toMatchObject({ code: "conflict", statusCode: 409, currentVersion: 9 })
  expect(result.error.message).toContain("--version <currentVersion>")
  expect(result.error.message).toContain("--force")
  expect(result.error.message).not.toContain("..")
})

test("delete moves to the trash by default and says so, --permanent deletes", async () => {
  fake = await excalidrawCliFake(() => fakeJson(fakeDrawing()))
  expect((await fake.cli(["drawings", "delete", "d1"])).json()).toEqual({ id: "d1", action: "movedToTrash" })
  expect((await fake.cli(["drawings", "delete", "d1", "--permanent"])).json().action).toBe("deletedPermanently")
  expect(fake.requests.map((request) => request.method)).toEqual(["PUT", "DELETE"])
  expect(fake.requests[0]!.body).toEqual({ collectionId: "trash" })
})

test("restore moves a trashed drawing into the given collection", async () => {
  fake = await excalidrawCliFake(() => fakeJson(fakeDrawing({ collectionId: "trash" })))
  expect((await fake.cli(["drawings", "restore", "d1", "--collection", "c1"])).code).toBe(0)
  expect(fake.requests[1]!.body).toEqual({ collectionId: "c1" })
})

test("duplicate creates a copy under the given name and collection", async () => {
  fake = await excalidrawCliFake((request) => fakeJson(fakeDrawing(request.method === "POST" ? { id: "d2" } : {})))
  const result = await fake.cli(["drawings", "duplicate", "d1", "--name", "Copy", "--collection", "c1"])
  expect(result.json()).toMatchObject({ id: "d2", url: `${fakeSite}/editor/d2` })
  expect(fake.requests[1]!.body).toMatchObject({ name: "Copy", collectionId: "c1" })
})

test("export prints the file, or writes it atomically and overwrites only with --overwrite", async () => {
  const elements = [
    { id: "a", type: "rectangle" },
    { id: "b", type: "rectangle", isDeleted: true },
  ]
  fake = await excalidrawCliFake(() => fakeJson(fakeDrawing({ elements })))
  expect((await fake.cli(["drawings", "export", "d1"])).json().elements).toHaveLength(1)
  expect((await fake.cli(["drawings", "export", "d1", "--include-deleted"])).json().elements).toHaveLength(2)

  const path = join(fake.directory, "out.excalidraw")
  expect((await fake.cli(["drawings", "export", "d1", "--output", path])).json()).toEqual({ path })
  expect(JSON.parse(await readFile(path, "utf8")).type).toBe("excalidraw")

  await writeFile(path, "keep")
  const requestCount = fake.requests.length
  const refused = await fake.cli(["drawings", "export", "d1", "--output", path])
  expect(refused.code).toBe(1)
  expect(refused.error.message).toContain("--overwrite")
  expect(fake.requests).toHaveLength(requestCount)
  expect(await readFile(path, "utf8")).toBe("keep")

  expect((await fake.cli(["drawings", "export", "d1", "--output", path, "--overwrite"])).code).toBe(0)
  expect((await readdir(fake.directory)).filter((name) => name.endsWith(".tmp"))).toEqual([])
})

test("--allow-file-origin allows a download and can be repeated", async () => {
  fake = await excalidrawCliFake((request) =>
    request.url.startsWith("https://excalidraw.example.com")
      ? fakeJson(fakeDrawing())
      : new Response("abc", { headers: { "Content-Type": "image/png" } }),
  )
  const stdin = JSON.stringify({
    elements: [],
    files: { a: { dataURL: "https://a.example.net/a" }, b: { dataURL: "https://b.example.net/b" } },
  })
  const refused = await fake.cli(["drawings", "create", "--file", "-"], { stdin })
  expect([refused.code, refused.error.code]).toEqual([1, "validation"])
  expect(fake.requests).toEqual([])
  const origins = ["--allow-file-origin", "https://a.example.net", "--allow-file-origin", "https://b.example.net"]
  const result = await fake.cli(["drawings", "create", "--file", "-", ...origins], { stdin })
  expect(result.code).toBe(0)
  expect(fake.requests).toHaveLength(3)
})

test("--timeout sets the wait for a request in seconds and refuses other values", async () => {
  fake = await excalidrawCliFake(() => {
    throw new DOMException("timed out", "TimeoutError")
  })
  const result = await fake.cli(["drawings", "list", "--timeout", "7"])
  expect(result.error.message).toContain("7000 ms")
  for (const value of ["0", "1.5", "abc"]) {
    expect((await fake.cli(["drawings", "list", "--timeout", value])).error.code).toBe("usage")
  }
  expect(fake.requests).toHaveLength(1)
})
