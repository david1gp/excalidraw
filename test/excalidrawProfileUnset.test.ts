import { afterEach, beforeEach, expect, test } from "bun:test"
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { excalidrawApiKeyStore } from "../src/config/excalidrawApiKeyStore.js"
import { excalidrawConfigFileRead } from "../src/config/excalidrawConfigFileRead.js"
import { excalidrawConfigPaths } from "../src/config/excalidrawConfigPaths.js"
import { excalidrawCredentialsPath } from "../src/config/excalidrawCredentialsPath.js"
import { excalidrawCredentialsRead } from "../src/config/excalidrawCredentialsRead.js"
import { excalidrawProfileDefaultSet } from "../src/config/excalidrawProfileDefaultSet.js"
import { excalidrawProfileSet } from "../src/config/excalidrawProfileSet.js"
import { excalidrawProfileUnset } from "../src/config/excalidrawProfileUnset.js"

const apiKey = "exd_storedKeyId00000_storedSecret"
const baseUrl = "https://excalidraw.example.com"

let directory: string
let env: Record<string, string>

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "excalidraw-profile-"))
  env = { HOME: directory }
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

const mode = async (path: string) => (await stat(path)).mode & 0o777

test("files are written with mode 0600 in 0700 directories without temp files", async () => {
  await excalidrawProfileSet({ profile: "work", baseUrl, env })
  expect((await excalidrawApiKeyStore({ profile: "work", apiKey: `${apiKey}\n`, env })).success).toBe(true)

  const paths = excalidrawConfigPaths(env)
  expect(await mode(paths.configDirectory)).toBe(0o700)
  expect(await mode(paths.credentialsDirectory)).toBe(0o700)
  expect(await mode(paths.configFile)).toBe(0o600)
  expect(await mode(join(paths.credentialsDirectory, "work.json"))).toBe(0o600)
  expect(await readdir(paths.credentialsDirectory)).toEqual(["work.json"])
  expect(JSON.parse(await readFile(join(paths.credentialsDirectory, "work.json"), "utf8"))).toEqual({
    apiKey,
    origin: baseUrl,
  })
})

test("the first profile becomes the default and later ones only on request", async () => {
  const defaultProfile = async () => {
    const config = await excalidrawConfigFileRead(env)
    return config.success ? config.data.defaultProfile : "unreadable"
  }
  await excalidrawProfileSet({ profile: "one", baseUrl, env })
  expect(await defaultProfile()).toBe("one")
  await excalidrawProfileSet({ profile: "two", baseUrl, env })
  expect(await defaultProfile()).toBe("one")
  await excalidrawProfileSet({ profile: "two", baseUrl, makeDefault: true, env })
  expect(await defaultProfile()).toBe("two")
  await excalidrawProfileUnset({ profile: "two", env })
  expect(await defaultProfile()).toBeUndefined()
  await excalidrawProfileSet({ profile: "three", baseUrl, env })
  expect(await defaultProfile()).toBe("three")
})

test("the default profile can be set and unsetting removes only that profile and its key", async () => {
  for (const profile of ["one", "two"]) {
    await excalidrawProfileSet({ profile, baseUrl, env })
    await excalidrawApiKeyStore({ profile, apiKey, env })
  }
  expect((await excalidrawProfileDefaultSet({ profile: "one", env })).success).toBe(true)
  expect((await excalidrawProfileUnset({ profile: "one", env })).success).toBe(true)

  const config = await excalidrawConfigFileRead(env)
  expect(config.success && config.data).toEqual({ profiles: { two: { baseUrl } } })
  expect(await readdir(excalidrawConfigPaths(env).credentialsDirectory)).toEqual(["two.json"])
  const removed = await excalidrawCredentialsRead("one", env)
  expect(removed.success && removed.data).toBeUndefined()
  expect((await excalidrawProfileUnset({ profile: "one", env })).success).toBe(false)
})

test("a key or default cannot be set for a profile that does not exist", async () => {
  expect((await excalidrawApiKeyStore({ profile: "nope", apiKey, env })).success).toBe(false)
  expect((await excalidrawProfileDefaultSet({ profile: "nope", env })).success).toBe(false)
})

test("a value that is not a key is not stored and not repeated", async () => {
  await excalidrawProfileSet({ profile: "work", baseUrl, env })
  const result = await excalidrawApiKeyStore({ profile: "work", apiKey: "secretValue", env })
  expect(result.success).toBe(false)
  expect(JSON.stringify(result)).not.toContain("secretValue")
})

test.each(["", ".", "..", "a..b", "../x", "a/b", "a\\b", ".hidden", "__proto__", "constructor"])(
  "the profile name %j is refused everywhere",
  async (profile) => {
    expect(excalidrawCredentialsPath(profile, env).success).toBe(false)
    expect((await excalidrawProfileSet({ profile, baseUrl, env })).success).toBe(false)
    expect((await excalidrawApiKeyStore({ profile, apiKey, env })).success).toBe(false)
    expect((await excalidrawProfileUnset({ profile, env })).success).toBe(false)
  },
)
