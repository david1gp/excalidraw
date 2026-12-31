import { expect, test } from "bun:test"
import { excalidrawConfigPaths } from "../src/config/excalidrawConfigPaths.js"

test.each([
  ["set", { HOME: "/test-home", XDG_CONFIG_HOME: "/test-xdg" }, "/test-xdg/excalidraw"],
  ["empty", { HOME: "/test-home", XDG_CONFIG_HOME: "" }, "/test-home/.config/excalidraw"],
  ["unset", { HOME: "/test-home" }, "/test-home/.config/excalidraw"],
])("config directory when XDG_CONFIG_HOME is %s", (_label, env, expected) => {
  expect(excalidrawConfigPaths(env)).toEqual({
    configDirectory: expected,
    configFile: `${expected}/config.json`,
    credentialsDirectory: `${expected}/credentials`,
  })
})
