import { expect, test } from "bun:test"
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import * as v from "valibot"
import { excalidrawJsonFileRead } from "../src/config/excalidrawJsonFileRead.js"

test("a private file readable by others is refused, except on win32", async () => {
  const directory = await mkdtemp(join(tmpdir(), "excalidraw-json-"))
  try {
    const path = join(directory, "private.json")
    await writeFile(path, "{}")
    await chmod(path, 0o644)
    const schema = v.object({})
    expect((await excalidrawJsonFileRead(path, schema, { private: true, platform: "linux" })).success).toBe(false)
    expect((await excalidrawJsonFileRead(path, schema, { private: true, platform: "win32" })).success).toBe(true)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
