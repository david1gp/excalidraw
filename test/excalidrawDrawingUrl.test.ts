import { describe, expect, test } from "bun:test"
import { excalidrawDrawingUrl } from "../src/client/drawing/excalidrawDrawingUrl.js"

describe("drawing URL", () => {
  test("is <site>/editor/<id>, also below a sub-path and with /api in the base URL", () => {
    for (const base of ["https://example.com/draw", "https://example.com/draw/", "https://example.com/draw/api"]) {
      expect(excalidrawDrawingUrl(base, "d1")).toMatchObject({ data: "https://example.com/draw/editor/d1" })
    }
  })

  test("refuses an id that would change the path", () => {
    expect(excalidrawDrawingUrl("https://example.com", "../x")).toMatchObject({ success: false, code: "validation" })
  })
})
