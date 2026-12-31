import { excalidrawElementTextSize } from "./excalidrawElementTextSize.js"
import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Fills in what the editor needs and the input lacks. Given values stay as they are.
export function excalidrawElementComplete(element: ExcalidrawElementInput): ExcalidrawStoredElement {
  const random = () => Math.floor(Math.random() * 2 ** 31)
  const complete: Record<string, unknown> = {
    ...element,
    id: element.id ?? crypto.randomUUID(),
    version: element.version ?? 1,
    versionNonce: element.versionNonce ?? random(),
    updated: element.updated ?? Date.now(),
    seed: element.seed ?? random(),
  }

  if (element.type === "text") {
    const text = element.text ?? ""
    const fontSize = element.fontSize ?? 20
    const size = excalidrawElementTextSize(text, fontSize)
    complete.text = text
    complete.originalText = element.originalText ?? text
    complete.fontSize = fontSize
    complete.fontFamily = element.fontFamily ?? 5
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
  }

  return complete as ExcalidrawStoredElement
}
