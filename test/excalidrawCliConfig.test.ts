import { afterEach, expect, test } from "bun:test"
import { stat, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { excalidrawCliFake } from "./excalidrawCliFake.js"
import { fakeJson, fakeKey, fakeSite } from "./excalidrawClientFake.js"

let fake: Awaited<ReturnType<typeof excalidrawCliFake>>
afterEach(() => fake.remove())

test("config path, set, show and unset edit the profiles without any request", async () => {
  fake = await excalidrawCliFake(undefined, { profile: false })
  const directory = join(fake.env.XDG_CONFIG_HOME, "excalidraw")
  expect((await fake.cli(["config", "path"])).json().configDirectory).toBe(directory)

  const first = await fake.cli(["config", "set", "--profile", "a", "--base-url", `${fakeSite}/api/`])
  expect(first.json()).toMatchObject({ profile: "a", baseUrl: fakeSite, defaultProfile: "a" })
  const second = await fake.cli(["config", "set", "--profile", "b", "--base-url", "https://b.example.com", "--default"])
  expect(second.json().defaultProfile).toBe("b")

  const shown = await fake.cli(["config", "show", "--profile", "a"])
  expect(shown.json()).toMatchObject({
    baseUrl: fakeSite,
    baseUrlSource: "profile",
    profileSource: "option",
    apiKey: null,
  })

  expect((await fake.cli(["config", "unset", "--profile", "a"])).json()).toEqual({ profile: "a", removed: true })
  expect((await fake.cli(["config", "unset", "--profile", "a"])).code).toBe(1)
  expect(fake.requests).toEqual([])
})

test("config show names the source of each value, with --base-url and --env-file, and masks the key", async () => {
  fake = await excalidrawCliFake()
  const envFile = join(fake.directory, "x.env")
  await writeFile(envFile, `EXCALIDRAW_API_KEY=${fakeKey}\n`)
  const shown = await fake.cli(["config", "show", "--base-url", "https://o.example.com", "--env-file", envFile])
  expect(shown.json()).toMatchObject({
    baseUrl: "https://o.example.com",
    baseUrlSource: "option",
    apiKeySource: "envFile",
    apiKey: "exd_test…",
  })
})

test("config set warns when a stored key belongs to the previous origin", async () => {
  fake = await excalidrawCliFake()
  const result = await fake.cli(["config", "set", "--profile", "work", "--base-url", "https://b.example.com"])
  expect(result.code).toBe(0)
  expect(result.warnings[0]).toContain("auth set-key")
})

test("set-key stores a piped key privately and prints it only masked", async () => {
  fake = await excalidrawCliFake()
  const result = await fake.cli(["auth", "set-key"], { stdin: `${fakeKey}\n` })
  expect(result.json()).toEqual({ profile: "work", origin: fakeSite, apiKey: "exd_test…" })
  const file = join(fake.env.XDG_CONFIG_HOME, "excalidraw", "credentials", "work.json")
  expect((await stat(file)).mode & 0o777).toBe(0o600)
})

test("set-key fails for empty or invalid input", async () => {
  fake = await excalidrawCliFake()
  expect((await fake.cli(["auth", "set-key"], { stdin: "" })).code).toBe(1)
  expect((await fake.cli(["auth", "set-key"], { stdin: "not-a-key" })).code).toBe(1)
})

test("set-key for a missing profile shows the config set command before reading anything", async () => {
  fake = await excalidrawCliFake(undefined, { profile: false })
  const result = await fake.cli(["auth", "set-key", "--profile", "home"], { keys: ["x"] })
  expect(result.code).toBe(1)
  expect(result.error.message).toContain("excalidraw config set --profile home --base-url")
  expect(result.rawModes).toEqual([])
})

test("set-key on a terminal reads without echo and restores the terminal", async () => {
  fake = await excalidrawCliFake()
  // Another key is stored before, so that the typed one can be told apart.
  await fake.cli(["auth", "set-key"], { stdin: "exd_otherKeyId00000_otherSecret" })
  const result = await fake.cli(["auth", "set-key"], { keys: [fakeKey, "x", "\u007f", "\r"] })
  expect(result.code).toBe(0)
  expect(result.rawModes).toEqual([true, false])
  expect(result.json().profile).toBe("work")
  const file = join(fake.env.XDG_CONFIG_HOME, "excalidraw", "credentials", "work.json")
  expect((await Bun.file(file).json()).apiKey).toBe(fakeKey)
})

test("set-key cancelled with Ctrl-C fails and restores the terminal", async () => {
  fake = await excalidrawCliFake()
  const result = await fake.cli(["auth", "set-key"], { keys: ["exd_testSecret", "\u0003"] })
  expect(result.code).toBe(1)
  expect(result.rawModes).toEqual([true, false])
  expect(result.error).toMatchObject({ code: "input", message: "Cancelled" })
})

test("auth status reports an accepted key without claiming write access", async () => {
  fake = await excalidrawCliFake((request) =>
    request.path === "/api/health" ? fakeJson({ status: "ok" }) : fakeJson({ drawings: [], totalCount: 0 }),
  )
  const result = await fake.cli(["auth", "status"])
  expect(result.code).toBe(0)
  expect(result.json()).toMatchObject({
    reachable: true,
    keyAccepted: true,
    profile: "work",
    apiKey: "exd_test…",
    apiKeySource: "profile",
    baseUrlSource: "profile",
  })
  expect(result.json().note).toContain("not checked")
  expect(fake.requests[1]!.query).toEqual({ limit: "1" })
})

test("auth status fails for a rejected key and for an unreachable server", async () => {
  fake = await excalidrawCliFake((request) =>
    request.path === "/api/health" ? fakeJson({ status: "ok" }) : fakeJson({ error: "Invalid or expired token" }, 401),
  )
  const rejected = await fake.cli(["auth", "status"])
  expect([rejected.code, rejected.json().keyAccepted, rejected.error.statusCode]).toEqual([1, false, 401])
  expect(rejected.error.op).toBe("excalidrawAuthStatus")
  await fake.remove()

  fake = await excalidrawCliFake(() => {
    throw new Error("connection refused")
  })
  const down = await fake.cli(["auth", "status"])
  expect([down.code, down.json().reachable, down.json().keyAccepted, down.error.code]).toEqual([
    1,
    false,
    null,
    "network",
  ])
  expect(fake.requests).toHaveLength(1)
})

test("health sends no key, and works with a base URL alone", async () => {
  fake = await excalidrawCliFake(() => fakeJson({ status: "ok" }), { profile: false })
  const result = await fake.cli(["health", "--base-url", fakeSite])
  expect(result.json()).toEqual({ status: "ok" })
  expect(fake.requests[0]!.headers.Authorization).toBeUndefined()
})

test("a stored key is not sent to another origin", async () => {
  fake = await excalidrawCliFake()
  const result = await fake.cli(["drawings", "list", "--base-url", "https://b.example.com"])
  expect([result.code, result.error.code]).toEqual([1, "config"])
  expect(fake.requests).toEqual([])
})
