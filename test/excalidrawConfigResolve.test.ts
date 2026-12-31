import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { excalidrawApiKeyStore } from "../src/config/excalidrawApiKeyStore.js"
import { excalidrawConfigPaths } from "../src/config/excalidrawConfigPaths.js"
import { excalidrawConfigResolve } from "../src/config/excalidrawConfigResolve.js"
import { excalidrawCredentialsPath } from "../src/config/excalidrawCredentialsPath.js"
import { excalidrawProfileSet } from "../src/config/excalidrawProfileSet.js"

const storedKey = "exd_storedKeyId00000_storedSecret"
const otherKey = "exd_otherKeyId000000_otherSecret"
const site = "https://excalidraw.example.com"

let directory: string
let env: Record<string, string>

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "excalidraw-config-"))
  env = { HOME: directory, XDG_CONFIG_HOME: join(directory, "xdg") }
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

async function profileCreate(profile: string, baseUrl: string, apiKey?: string) {
  expect((await excalidrawProfileSet({ profile, baseUrl, makeDefault: true, env })).success).toBe(true)
  if (apiKey === undefined) return
  expect((await excalidrawApiKeyStore({ profile, apiKey, env })).success).toBe(true)
}

async function envFileCreate(text: string) {
  const path = join(directory, "test.env")
  await writeFile(path, text)
  return path
}

async function failureMessage(options: Parameters<typeof excalidrawConfigResolve>[0]) {
  const result = await excalidrawConfigResolve(options)
  expect(result.success).toBe(false)
  const text = JSON.stringify(result)
  expect(text).not.toContain("Secret")
  return result.success ? "" : result.errorMessage
}

describe("precedence", () => {
  test("values come from the default profile when nothing else is set", async () => {
    await profileCreate("work", `${site}/api/`, storedKey)
    const result = await excalidrawConfigResolve({ env })
    expect(result.success && result.data).toEqual({
      baseUrl: site,
      baseUrlSource: "profile",
      apiKey: storedKey,
      apiKeySource: "profile",
      profile: "work",
      profileSource: "profile",
    })
  })

  test("the env file beats the profile", async () => {
    await profileCreate("work", site, storedKey)
    const envFile = await envFileCreate(`EXCALIDRAW_BASE_URL=${site}/sub\nEXCALIDRAW_API_KEY=${otherKey}`)
    const result = await excalidrawConfigResolve({ env, envFile })
    expect(result.success && result.data).toMatchObject({
      baseUrl: `${site}/sub`,
      baseUrlSource: "envFile",
      apiKey: otherKey,
      apiKeySource: "envFile",
    })
  })

  test("the environment beats the env file", async () => {
    const envFile = await envFileCreate(
      `EXCALIDRAW_BASE_URL=${site}/file\nEXCALIDRAW_API_KEY=${storedKey}\nEXCALIDRAW_PROFILE=file`,
    )
    const result = await excalidrawConfigResolve({
      env: { ...env, EXCALIDRAW_BASE_URL: `${site}/env`, EXCALIDRAW_API_KEY: otherKey, EXCALIDRAW_PROFILE: "env" },
      envFile,
    })
    expect(result.success && result.data).toEqual({
      baseUrl: `${site}/env`,
      baseUrlSource: "environment",
      apiKey: otherKey,
      apiKeySource: "environment",
      profile: "env",
      profileSource: "environment",
    })
  })

  test("options beat the environment", async () => {
    const result = await excalidrawConfigResolve({
      env: { ...env, EXCALIDRAW_BASE_URL: `${site}/env`, EXCALIDRAW_API_KEY: otherKey, EXCALIDRAW_PROFILE: "env" },
      baseUrl: `${site}/option`,
      apiKey: storedKey,
      profile: "option",
    })
    expect(result.success && result.data).toMatchObject({
      baseUrlSource: "option",
      apiKeySource: "option",
      profile: "option",
      profileSource: "option",
    })
  })

  test("empty variables count as unset and the key may be missing", async () => {
    await profileCreate("work", site)
    const result = await excalidrawConfigResolve({ env: { ...env, EXCALIDRAW_BASE_URL: "", EXCALIDRAW_API_KEY: "" } })
    expect(result.success && result.data).toEqual({
      baseUrl: site,
      baseUrlSource: "profile",
      profile: "work",
      profileSource: "profile",
    })
  })
})

describe("stored key origin rule", () => {
  test("a base URL on another path of the same origin keeps the stored key", async () => {
    await profileCreate("work", site, storedKey)
    const result = await excalidrawConfigResolve({ env, baseUrl: `${site}:443/other` })
    expect(result.success && result.data.apiKey).toBe(storedKey)
  })

  test.each([
    ["another host", "https://other.example.com"],
    ["plain http", "http://excalidraw.example.com"],
    ["another port", "https://excalidraw.example.com:8443"],
  ])("%s from the environment is refused and both origins are named", async (_label, baseUrl) => {
    await profileCreate("work", site, storedKey)
    const message = await failureMessage({ env: { ...env, EXCALIDRAW_BASE_URL: baseUrl } })
    expect(message).toContain(site)
    expect(message).toContain(new URL(baseUrl).origin)
  })

  test("another origin from the env file or an option is refused", async () => {
    await profileCreate("work", site, storedKey)
    const envFile = await envFileCreate("EXCALIDRAW_BASE_URL=https://other.example.com")
    await failureMessage({ env, envFile })
    await failureMessage({ env, baseUrl: "https://other.example.com" })
  })

  test("another origin works with an explicitly given key", async () => {
    await profileCreate("work", site, storedKey)
    const result = await excalidrawConfigResolve({ env, baseUrl: "https://other.example.com", apiKey: otherKey })
    expect(result.success && result.data.apiKey).toBe(otherKey)
  })

  test("a credentials file without a profile in config.json is never used", async () => {
    await profileCreate("work", site, storedKey)
    await writeFile(excalidrawConfigPaths(env).configFile, "{}")
    await failureMessage({ env, profile: "work", baseUrl: site })
  })
})

describe("changed profile base URL", () => {
  const moved = "https://other.example.com"

  test("the stored key is refused until it is stored again", async () => {
    await profileCreate("work", site, storedKey)
    await profileCreate("work", moved)
    const message = await failureMessage({ env })
    expect(message).toContain(site)
    expect(message).toContain(moved)
    expect(message).toContain("auth set-key")
    expect(message).not.toContain(storedKey)

    expect((await excalidrawApiKeyStore({ profile: "work", apiKey: storedKey, env })).success).toBe(true)
    const result = await excalidrawConfigResolve({ env })
    expect(result.success && result.data).toMatchObject({ baseUrl: moved, apiKey: storedKey })
  })

  test("another path on the same origin keeps the stored key", async () => {
    await profileCreate("work", site, storedKey)
    await profileCreate("work", `${site}/sub`)
    const result = await excalidrawConfigResolve({ env })
    expect(result.success && result.data).toMatchObject({ baseUrl: `${site}/sub`, apiKey: storedKey })
  })
})

describe("resolving without a key", () => {
  const resolvedWithoutKey = { baseUrlSource: "profile", profile: "work", profileSource: "profile" } as const

  test("a stored key for another origin is not an error", async () => {
    await profileCreate("work", site, storedKey)
    await profileCreate("work", "https://other.example.com")
    const result = await excalidrawConfigResolve({ env, skipApiKey: true })
    expect(result.success && result.data).toEqual({ ...resolvedWithoutKey, baseUrl: "https://other.example.com" })
  })

  test("an unreadable credentials file and an invalid given key are ignored", async () => {
    await profileCreate("work", site, storedKey)
    const path = excalidrawCredentialsPath("work", env)
    if (!path.success) return expect.unreachable()
    await writeFile(path.data, "not json")
    await chmod(path.data, 0o000)
    const result = await excalidrawConfigResolve({
      env: { ...env, EXCALIDRAW_API_KEY: "broken" },
      skipApiKey: true,
    })
    expect(result.success && result.data).toEqual({ ...resolvedWithoutKey, baseUrl: site })
  })
})

describe("broken input", () => {
  test("a credentials file readable by others is refused", async () => {
    await profileCreate("work", site, storedKey)
    const path = excalidrawCredentialsPath("work", env)
    if (!path.success) return expect.unreachable()
    await chmod(path.data, 0o640)
    expect(await failureMessage({ env })).toContain("group or others")
  })

  test("malformed JSON is reported without its content", async () => {
    await profileCreate("work", site, storedKey)
    const path = excalidrawCredentialsPath("work", env)
    if (!path.success) return expect.unreachable()
    await writeFile(path.data, `{"apiKey": ${storedKey}`)
    expect(await failureMessage({ env })).toContain("invalid JSON")
    await writeFile(path.data, `{"apiKey": "${storedKey} x"}`)
    expect(await failureMessage({ env })).toContain("invalid content")
    await writeFile(excalidrawConfigPaths(env).configFile, `{"profiles": "${storedKey}"}`)
    expect(await failureMessage({ env })).toContain("invalid content")
    await writeFile(excalidrawConfigPaths(env).configFile, storedKey)
    expect(await failureMessage({ env })).toContain("invalid JSON")
  })

  test("invalid keys, URLs and env file lines are reported without the key", async () => {
    await failureMessage({ env, baseUrl: site, apiKey: `${storedKey}\nX` })
    await failureMessage({ env, baseUrl: `https://user:${storedKey}@excalidraw.example.com` })
    await failureMessage({ env, baseUrl: storedKey })
    await failureMessage({ env, baseUrl: site, profile: storedKey })
    await failureMessage({ env, envFile: await envFileCreate(`EXCALIDRAW_API_KEY ${storedKey}`) })
  })

  test("a missing base URL, profile or env file is an error", async () => {
    expect(await failureMessage({ env })).toContain("No base URL")
    expect(await failureMessage({ env, profile: "nope" })).toContain('"nope" does not exist')
    expect(await failureMessage({ env, envFile: join(directory, "missing.env") })).toContain("missing.env")
  })
})
