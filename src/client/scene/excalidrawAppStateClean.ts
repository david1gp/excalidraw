import * as v from "valibot"

const range = (min: number, max: number) => v.nullable(v.pipe(v.number(), v.minValue(min), v.maxValue(max)))
const fontFamily = v.union([v.pipe(v.number(), v.minValue(0)), v.pipe(v.string(), v.maxLength(200))])
const flags = v.nullable(v.record(v.string(), v.boolean()))
const color = v.pipe(
  v.string(),
  v.maxLength(64),
  v.regex(
    /^(#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]{3,30}|(rgba?|hsla?)\([0-9a-z.,%\s/+-]{1,48}\))$/i,
  ),
)
const defaultElementStyle = v.pipe(
  v.strictObject({
    strokeColor: v.optional(color),
    backgroundColor: v.optional(color),
    fillStyle: v.optional(v.picklist(["hachure", "cross-hatch", "solid", "zigzag"])),
    strokeWidth: v.optional(v.pipe(v.number(), v.gtValue(0), v.maxValue(50))),
    strokeStyle: v.optional(v.picklist(["solid", "dashed", "dotted"])),
    roughness: v.optional(v.picklist([0, 1, 2])),
    roundness: v.optional(v.picklist(["sharp", "round"])),
    fontFamily: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1000))),
    fontSize: v.optional(v.pipe(v.number(), v.minValue(1), v.maxValue(500))),
  }),
  v.check((style) => Object.keys(style).length > 0),
)

// The server's rules for the appState values it checks. One wrong value makes it reject the whole save.
const rules: Record<string, v.GenericSchema> = {
  defaultElementStyle: v.nullable(defaultElementStyle),
  gridSize: range(0, 1000),
  gridStep: range(1, 1000),
  viewBackgroundColor: v.nullable(v.string()),
  currentItemStrokeColor: v.nullable(v.string()),
  currentItemBackgroundColor: v.nullable(v.string()),
  currentItemFillStyle: v.nullable(v.picklist(["solid", "hachure", "cross-hatch", "zigzag", "dots"])),
  currentItemStrokeWidth: range(0, 50),
  currentItemStrokeStyle: v.nullable(v.picklist(["solid", "dashed", "dotted"])),
  currentItemRoundness: v.nullable(
    v.union([
      v.picklist(["sharp", "round"]),
      v.object({ type: v.picklist(["round", "sharp"]), value: v.pipe(v.number(), v.minValue(0), v.maxValue(1)) }),
    ]),
  ),
  currentItemFontSize: range(1, 500),
  currentItemFontFamily: v.nullable(fontFamily),
  currentItemTextAlign: v.nullable(v.picklist(["left", "center", "right"])),
  currentItemVerticalAlign: v.nullable(v.picklist(["top", "middle", "bottom"])),
  scrollX: range(-10_000_000, 10_000_000),
  scrollY: range(-10_000_000, 10_000_000),
  zoom: v.nullable(v.object({ value: v.pipe(v.number(), v.minValue(0.01), v.maxValue(100)) })),
  selection: v.nullable(v.array(v.string())),
  selectedElementIds: flags,
  selectedGroupIds: flags,
  activeEmbeddable: v.nullable(v.object({ elementId: v.string(), state: v.string() })),
  activeTool: v.nullable(v.object({ type: v.string(), customType: v.nullish(v.string()) })),
  cursorX: v.nullable(v.pipe(v.number(), v.finite())),
  cursorY: v.nullable(v.pipe(v.number(), v.finite())),
  collaborators: v.nullable(v.record(v.string(), v.unknown())),
}

// Drops the view settings the server would reject and says which.
export function excalidrawAppStateClean(appState: Record<string, unknown>): {
  appState: Record<string, unknown>
  warnings: string[]
} {
  const clean: Record<string, unknown> = {}
  const warnings: string[] = []
  for (const [key, value] of Object.entries(appState)) {
    const rule = Object.hasOwn(rules, key) ? rules[key] : undefined
    // For other keys the server rejects strings that are empty after removing markup.
    const accepted = rule
      ? v.is(rule, value)
      : typeof value !== "string" || value === "" || value.replace(/<[^>]*>|\p{Cc}/gu, "").trim() !== ""
    if (accepted) clean[key] = value
    else warnings.push(`appState.${key} is left out, the server would reject its value`)
  }
  return { appState: clean, warnings }
}
