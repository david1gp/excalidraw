import { type ExcalidrawElementInput } from "./excalidrawElementInputSchema.js"
import { type ExcalidrawStoredElement } from "./excalidrawStoredElementSchema.js"

// Values that were generated or measured, not chosen: an input that replaces an element and lacks them keeps the
// stored ones, so that it does not look changed. `stored` must be complete.
export function excalidrawElementInherit(
  input: ExcalidrawElementInput,
  stored: ExcalidrawStoredElement,
): ExcalidrawElementInput {
  const inherited: Record<string, unknown> = { ...input }
  const keep = (...keys: string[]) => {
    for (const key of keys) inherited[key] ??= stored[key]
  }

  keep("seed", "index")
  if (input.type === "image" && input.fileId === stored.fileId) keep("status")
  const isSameText =
    input.type === "text" &&
    (input.text ?? "") === stored.text &&
    (input.fontSize ?? 20) === stored.fontSize &&
    (input.fontFamily ?? 5) === stored.fontFamily
  if (isSameText) keep("lineHeight", "width", "height")

  return inherited as ExcalidrawElementInput
}
