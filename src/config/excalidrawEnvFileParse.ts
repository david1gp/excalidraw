import { createResult, createResultError, type Result } from "#result"

// Errors name the line number only, the line may hold a key.
export function excalidrawEnvFileParse(text: string): Result<Record<string, string>> {
  const op = "excalidrawEnvFileParse"
  const values: Record<string, string> = {}

  for (const [index, sourceLine] of text.split(/\r?\n/).entries()) {
    const line = sourceLine.replace(/^\uFEFF/, "").trim()
    if (line === "" || line.startsWith("#")) continue

    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line)
    const name = match?.[1]
    const rawValue = match?.[2]
    if (name === undefined || rawValue === undefined) {
      return createResultError(op, `Invalid env file entry on line ${index + 1}`)
    }

    if (rawValue.startsWith('"') || rawValue.startsWith("'")) {
      const quoted = /^(?:"([^"]*)"|'([^']*)')(?:\s+#.*)?$/.exec(rawValue)
      if (!quoted) return createResultError(op, `Invalid quoted value in env file on line ${index + 1}`)
      values[name] = quoted[1] ?? quoted[2] ?? ""
      continue
    }

    values[name] = rawValue.startsWith("#") ? "" : rawValue.replace(/\s+#.*$/, "")
  }

  return createResult(values)
}
