import { excalidrawElementLineHeight } from "./excalidrawElementLineHeight.js"
import { excalidrawElementTextSize } from "./excalidrawElementTextSize.js"
import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Fills in every default that Excalidraw 0.18.1 adds when it loads an element, because an open editor tab takes
// elements over as they are. Given values stay as they are. The fractional `index` depends on the other elements,
// see excalidrawElementIndexAssign.
export function excalidrawElementComplete(element: ExcalidrawElementInput): ExcalidrawStoredElement {
  const random = () => Math.floor(Math.random() * 2 ** 31)
  const complete: Record<string, unknown> = {
    ...element,
    id: element.id ?? crypto.randomUUID(),
    version: element.version ?? 1,
    versionNonce: element.versionNonce ?? random(),
    updated: element.updated ?? Date.now(),
    seed: element.seed ?? random(),
    isDeleted: element.isDeleted ?? false,
    x: element.x ?? 0,
    y: element.y ?? 0,
    width: element.width ?? 0,
    height: element.height ?? 0,
    angle: element.angle ?? 0,
    strokeColor: element.strokeColor ?? "#1e1e1e",
    backgroundColor: element.backgroundColor ?? "transparent",
    fillStyle: element.fillStyle ?? "solid",
    strokeWidth: element.strokeWidth ?? 2,
    strokeStyle: element.strokeStyle ?? "solid",
    roughness: element.roughness ?? 1,
    opacity: element.opacity ?? 100,
    groupIds: element.groupIds ?? [],
    frameId: element.frameId ?? null,
    roundness: element.roundness ?? null,
    boundElements: element.boundElements ?? [],
    link: element.link ?? null,
    locked: element.locked ?? false,
  }
  // A null or absent value of the input takes the default, any other one is kept.
  const fill = (defaults: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(defaults)) complete[key] ??= value
  }

  if (element.type === "text") {
    const text = element.text ?? ""
    const fontSize = element.fontSize ?? 20
    const fontFamily = element.fontFamily ?? 5
    // Like Excalidraw: a given height says which line height was meant.
    const lineHeight =
      element.lineHeight ??
      (element.height && text
        ? element.height / text.split("\n").length / fontSize
        : excalidrawElementLineHeight(fontFamily))
    const size = excalidrawElementTextSize(text, fontSize, lineHeight)
    fill({
      text,
      originalText: text,
      fontSize,
      fontFamily,
      lineHeight,
      textAlign: "left",
      verticalAlign: "top",
      containerId: null,
      autoResize: true,
    })
    // Without a size the editor draws the text clipped away.
    complete.width = element.width ?? size.width
    complete.height = element.height ?? size.height
  }

  if (element.type === "arrow" || element.type === "line" || element.type === "freedraw") {
    if (element.points == null) {
      // An arrow or line without points leaves the editor stuck on loading.
      const width = element.width ?? (element.height == null ? 100 : 0)
      const height = element.height ?? 0
      complete.points = [
        [0, 0],
        [width, height],
      ]
      complete.width = element.width ?? Math.abs(width)
      complete.height = element.height ?? Math.abs(height)
    } else {
      const extent = (axis: 0 | 1) => {
        const values = element.points!.map((point) => point[axis])
        return values.length === 0 ? 0 : Math.max(...values) - Math.min(...values)
      }
      complete.width = element.width ?? extent(0)
      complete.height = element.height ?? extent(1)
    }
    fill({ lastCommittedPoint: null })
  }

  if (element.type === "arrow" || element.type === "line") {
    fill({ startBinding: null, endBinding: null, startArrowhead: null })
    // null is a value of its own here: an arrow without a head.
    if (complete.endArrowhead === undefined) complete.endArrowhead = element.type === "arrow" ? "arrow" : null
    if (element.type === "arrow") fill({ elbowed: false })
    for (const key of ["startBinding", "endBinding"]) {
      const binding = complete[key]
      if (typeof binding === "object" && binding !== null) complete[key] = { focus: 0, ...binding }
    }
  }

  if (element.type === "freedraw") {
    const pressures = Array.isArray(complete.pressures) ? complete.pressures : []
    fill({ pressures: [], simulatePressure: pressures.length === 0 })
  }

  if (element.type === "image") {
    // "saved" and not "pending" as after loading: the editor would set it itself and save the drawing for it.
    fill({ fileId: null, status: element.fileId ? "saved" : "pending", scale: [1, 1], crop: null })
  }

  if (element.type === "frame" || element.type === "magicframe") fill({ name: null })

  return complete as ExcalidrawStoredElement
}
