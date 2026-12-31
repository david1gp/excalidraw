// For the commands that can download images named by a scene.
export const excalidrawCliAllowFileOriginFlag = {
  kind: "parsed",
  parse: String,
  optional: true,
  variadic: true,
  brief: "Also download images from this origin, e.g. https://files.example.com (repeatable)",
  placeholder: "origin",
} as const
