import { excalidrawElementComplete } from "./excalidrawElementComplete.js"
import { excalidrawElementLineHeight } from "./excalidrawElementLineHeight.js"
import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { excalidrawElementTextSize } from "./excalidrawElementTextSize.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Lays the given fields over an existing element and raises its version, so that open editors take it.
export function excalidrawElementMerge(
  existing: ExcalidrawStoredElement,
  input: ExcalidrawElementInput,
): ExcalidrawStoredElement {
  const merged: Record<string, unknown> = { ...existing, ...input }
  // Upserting a removed element brings it back.
  if (input.isDeleted === undefined && existing.isDeleted) merged.isDeleted = false

  if (merged.type === "text") {
    if (input.text != null && input.originalText === undefined) merged.originalText = input.text
    // Another font has another line height.
    if (input.fontFamily != null && input.fontFamily !== existing.fontFamily && input.lineHeight == null) {
      merged.lineHeight = excalidrawElementLineHeight(input.fontFamily)
    }
    if (input.text != null || input.fontSize != null) {
      const size = excalidrawElementTextSize(
        String(merged.text ?? ""),
        Number(merged.fontSize ?? 20),
        Number(merged.lineHeight ?? excalidrawElementLineHeight(merged.fontFamily)),
      )
      if (input.width === undefined) merged.width = size.width
      if (input.height === undefined) merged.height = size.height
    }
  }
  // New points, old size: let the size be derived again.
  if (input.points != null) {
    if (input.width === undefined) delete merged.width
    if (input.height === undefined) delete merged.height
  }

  merged.version = Math.max(existing.version ?? 0, input.version ?? 0) + 1
  merged.versionNonce = undefined
  merged.updated = undefined
  return excalidrawElementComplete(merged as ExcalidrawElementInput)
}
