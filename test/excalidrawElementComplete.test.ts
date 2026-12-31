import { describe, expect, test } from "bun:test"
import { excalidrawElementComplete } from "../src/client/element/excalidrawElementComplete.js"

const common = {
  isDeleted: false,
  angle: 0,
  strokeColor: "#1e1e1e",
  backgroundColor: "transparent",
  fillStyle: "solid",
  strokeWidth: 2,
  strokeStyle: "solid",
  roughness: 1,
  opacity: 100,
  groupIds: [],
  frameId: null,
  roundness: null,
  boundElements: [],
  link: null,
  locked: false,
}

describe("element defaults as after Excalidraw's restore", () => {
  test("every type gets the common fields", () => {
    for (const type of ["rectangle", "ellipse", "diamond", "text", "arrow", "line", "freedraw", "image", "frame"]) {
      expect(excalidrawElementComplete({ type })).toMatchObject(common)
    }
  })

  test("each type gets its own fields", () => {
    expect(excalidrawElementComplete({ type: "text", text: "a\nb", fontFamily: 6 })).toMatchObject({
      originalText: "a\nb",
      fontSize: 20,
      lineHeight: 1.35,
      height: 54,
      textAlign: "left",
      verticalAlign: "top",
      containerId: null,
      autoResize: true,
    })
    const linear = { startBinding: null, endBinding: null, lastCommittedPoint: null, startArrowhead: null }
    expect(excalidrawElementComplete({ type: "arrow" })).toMatchObject({
      ...linear,
      endArrowhead: "arrow",
      elbowed: false,
    })
    expect(excalidrawElementComplete({ type: "line" })).toMatchObject({ ...linear, endArrowhead: null })
    expect(excalidrawElementComplete({ type: "freedraw" })).toMatchObject({ pressures: [], simulatePressure: true })
    expect(excalidrawElementComplete({ type: "image", fileId: "f" })).toMatchObject({
      status: "saved",
      scale: [1, 1],
      crop: null,
    })
    expect(excalidrawElementComplete({ type: "frame" })).toMatchObject({ name: null })
  })

  test("given values stay, also falsy ones and an arrow without a head", () => {
    const given = { id: "a", type: "arrow", opacity: 0, roughness: 0, strokeColor: "red", endArrowhead: null }
    expect(excalidrawElementComplete(given)).toMatchObject(given)
  })
})
