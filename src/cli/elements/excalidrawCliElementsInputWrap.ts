// A bare array of elements or a single element becomes { elements }. Scenes pass unchanged.
export function excalidrawCliElementsInputWrap(input: unknown): unknown {
  if (Array.isArray(input)) return { elements: input }
  if (typeof input !== "object" || input === null) return input
  const isScene =
    "elements" in input || "files" in input || "appState" in input || ("type" in input && input.type === "excalidraw")
  return isScene ? input : { elements: [input] }
}
