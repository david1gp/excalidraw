import { afterEach, expect, test } from "bun:test"
import { readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { excalidrawCliFake } from "./excalidrawCliFake.js"
import { fakeDrawing, fakeJson } from "./excalidrawClientFake.js"

let fake: Awaited<ReturnType<typeof excalidrawCliFake>>
afterEach(() => fake.remove())

const elements = [
  { id: "a", type: "rectangle", version: 1 },
  { id: "-b", type: "rectangle", version: 1, isDeleted: true },
]
const drawings = () => fakeJson(fakeDrawing({ elements }))

test("elements list hides removed elements unless --include-deleted", async () => {
  fake = await excalidrawCliFake(drawings)
  expect((await fake.cli(["elements", "list", "d1"])).json().elements).toHaveLength(1)
  expect((await fake.cli(["elements", "list", "d1", "--include-deleted"])).json().elements).toHaveLength(2)
})

test("elements upsert accepts one element, an array and a scene", async () => {
  fake = await excalidrawCliFake(drawings)
  const one = { id: "n", type: "rectangle" }
  for (const input of [one, [one], { elements: [one] }, { type: "excalidraw", elements: [one] }]) {
    const result = await fake.cli(["elements", "upsert", "d1", "--file", "-"], { stdin: JSON.stringify(input) })
    expect(result.json().elementIds).toEqual(["n"])
  }
  const writes = fake.requests.filter((request) => request.method === "PUT")
  expect(writes.map((request) => request.body.elements.map((element: any) => element.id))).toEqual(
    Array.from({ length: 4 }, () => ["a", "-b", "n"]),
  )
})

test("elements remove takes several ids and fails for unknown ones", async () => {
  fake = await excalidrawCliFake(drawings)
  expect((await fake.cli(["elements", "remove", "d1", "a"])).json().elementIds).toEqual(["a"])
  const unknown = await fake.cli(["elements", "remove", "d1", "a", "zz"])
  expect([unknown.code, unknown.error.code]).toEqual([1, "notFound"])
  const dashed = await fake.cli(["elements", "remove", "d1", "--", "-b"])
  expect(dashed.error.message).toContain('"-b"')
})

test("collections list, create, rename and delete call their routes", async () => {
  fake = await excalidrawCliFake((request) =>
    request.method === "GET" ? fakeJson([{ id: "c1", name: "A" }]) : fakeJson({ id: "c1", name: "A" }),
  )
  expect((await fake.cli(["collections", "list"])).json()).toHaveLength(1)
  expect((await fake.cli(["collections", "create", "A"])).json().id).toBe("c1")
  expect((await fake.cli(["collections", "rename", "c1", "B"])).code).toBe(0)
  expect((await fake.cli(["collections", "delete", "c1"])).json()).toEqual({ id: "c1", action: "deleted" })
  expect(fake.requests.map((request) => `${request.method} ${request.path}`)).toEqual([
    "GET /api/collections",
    "POST /api/collections",
    "PUT /api/collections/c1",
    "DELETE /api/collections/c1",
  ])
})

test("files get writes raw bytes to a pipe or a file, and refuses a terminal", async () => {
  const image = new Uint8Array([137, 80, 78, 71, 0, 255])
  fake = await excalidrawCliFake(() => new Response(image, { headers: { "content-type": "image/png" } }))

  const piped = await fake.cli(["files", "get", "d1", "f1"])
  expect([piped.code, piped.stdout]).toEqual([0, ""])
  expect(piped.bytes).toEqual([image])

  const terminal = await fake.cli(["files", "get", "d1", "f1"], { stdoutIsTerminal: true })
  expect([terminal.code, terminal.error.code]).toEqual([1, "usage"])
  expect(fake.requests).toHaveLength(1)

  const path = join(fake.directory, "a.png")
  const written = await fake.cli(["files", "get", "d1", "f1", "--output", path], { stdoutIsTerminal: true })
  expect(written.json()).toEqual({ path })
  expect(new Uint8Array(await readFile(path))).toEqual(image)

  await writeFile(path, "keep")
  expect((await fake.cli(["files", "get", "d1", "f1", "--output", path])).code).toBe(1)
  expect((await fake.cli(["files", "get", "d1", "f1", "--output", path, "--overwrite"])).code).toBe(0)
})
