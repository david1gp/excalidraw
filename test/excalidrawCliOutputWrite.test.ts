import { afterEach, beforeEach, expect, test } from "bun:test"
import { lstat, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { excalidrawCliOutputWrite } from "../src/cli/shared/excalidrawCliOutputWrite.js"

let directory: string

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "excalidraw-output-"))
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

test("overwrite replaces a regular file", async () => {
  const path = join(directory, "out")
  await writeFile(path, "old")
  expect((await excalidrawCliOutputWrite(path, "new", true)).success).toBe(true)
  expect(await readFile(path, "utf8")).toBe("new")
})

test("overwrite writes through a symlink to a regular file", async () => {
  await mkdir(join(directory, "sub"))
  const target = join(directory, "sub", "target")
  const path = join(directory, "link")
  await writeFile(target, "old")
  await symlink(target, path)
  expect((await excalidrawCliOutputWrite(path, "new", true)).success).toBe(true)
  expect((await lstat(path)).isSymbolicLink()).toBe(true)
  expect(await readFile(target, "utf8")).toBe("new")
  expect(await readdir(join(directory, "sub"))).toEqual(["target"])
})

test("overwrite refuses anything that is not a regular file", async () => {
  await mkdir(join(directory, "folder"))
  await symlink("/dev/null", join(directory, "device"))
  await symlink(join(directory, "missing"), join(directory, "dangling"))
  const socket = Bun.listen({ unix: join(directory, "socket"), socket: { data: () => undefined } })
  try {
    for (const name of ["folder", "device", "dangling", "socket"]) {
      const written = await excalidrawCliOutputWrite(join(directory, name), "new", true)
      expect(written.success ? "" : written.errorMessage).toContain("not a regular file")
    }
    expect((await readdir(directory)).filter((name) => name.endsWith(".tmp"))).toEqual([])
  } finally {
    socket.stop(true)
  }
})
