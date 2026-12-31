import { expect, test } from "bun:test"
import { excalidrawBaseUrlNormalize } from "../src/config/excalidrawBaseUrlNormalize.js"

test.each([
  ["https://excalidraw.example.com///", "https://excalidraw.example.com"],
  ["https://excalidraw.example.com/api/", "https://excalidraw.example.com"],
  ["http://excalidraw.example.com:8080/draw/api", "http://excalidraw.example.com:8080/draw"],
  ["https://excalidraw.example.com/draw/", "https://excalidraw.example.com/draw"],
  ["https://excalidraw.example.com/apis", "https://excalidraw.example.com/apis"],
])("normalises %s", (input, expected) => {
  const result = excalidrawBaseUrlNormalize(input)
  expect(result.success && result.data).toBe(expected)
})

test.each([
  "excalidraw.example.com",
  "ftp://excalidraw.example.com",
  "https://user@excalidraw.example.com",
  "https://:password@excalidraw.example.com",
  "https://excalidraw.example.com?a=1",
  "https://excalidraw.example.com/?",
  "https://excalidraw.example.com/#x",
])("rejects %s", (input) => {
  expect(excalidrawBaseUrlNormalize(input).success).toBe(false)
})
