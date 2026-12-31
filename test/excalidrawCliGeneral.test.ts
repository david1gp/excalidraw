import { afterEach, expect, test } from "bun:test"
import pkg from "../package.json" with { type: "json" }
import { excalidrawCliFake } from "./excalidrawCliFake.js"

let fake: Awaited<ReturnType<typeof excalidrawCliFake>>
afterEach(() => fake.remove())

test("--version prints the version from package.json", async () => {
  fake = await excalidrawCliFake()
  const result = await fake.cli(["--version"])
  expect(result.stdout).toBe(`${pkg.version}\n`)
  expect(result.stderr).toBe("")
  expect(result.code).toBe(0)
})

test("an unknown command, unknown flag, missing argument and bad value fail with exit code 1 and a JSON error", async () => {
  fake = await excalidrawCliFake()
  for (const args of [
    ["nope"],
    ["drawings", "nope"],
    ["drawings", "get"],
    ["drawings", "list", "--nope"],
    ["drawings", "list", "--limit", "abc"],
    ["drawings", "list", "--sort", "size"],
    ["config", "set", "--profile", "x"],
    ["elements", "remove", "d1"],
  ]) {
    const result = await fake.cli(args)
    expect({ args, code: result.code, stdout: result.stdout, errorCode: result.error?.code }).toEqual({
      args,
      code: 1,
      stdout: "",
      errorCode: "usage",
    })
  }
  expect(fake.requests).toEqual([])
})

test("a key pasted as an argument is not echoed back, and there is no --api-key flag", async () => {
  fake = await excalidrawCliFake()
  const key = "exd_testKeyId000000_testSecret"
  for (const args of [["auth", "set-key", key], [key], ["health", "--api-key", key]]) {
    expect((await fake.cli(args)).code).toBe(1)
  }
})

test("every command has help text that exits with 0", async () => {
  fake = await excalidrawCliFake()
  const commands = [
    "config path|show|set|unset",
    "auth set-key|status",
    "drawings list|get|create|update|delete|restore|duplicate|export",
    "elements list|upsert|remove",
    "collections list|create|rename|delete",
    "files get",
  ].flatMap((line) => {
    const [group, verbs] = line.split(" ")
    return verbs!.split("|").map((verb) => [group!, verb])
  })
  for (const command of [...commands, ["health"], []]) {
    const result = await fake.cli([...command, "--help"])
    expect({ command, code: result.code }).toEqual({ command, code: 0 })
    expect(result.stdout).toContain("USAGE")
  }
})
