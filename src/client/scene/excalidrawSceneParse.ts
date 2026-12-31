import * as v from "valibot"
import { createResult } from "#result"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawScene, excalidrawSceneSchema } from "./excalidrawSceneSchema.js"

export function excalidrawSceneParse(op: string, input: unknown): ExcalidrawResult<ExcalidrawScene> {
  const parsed = v.safeParse(excalidrawSceneSchema, input)
  if (!parsed.success) {
    const details = parsed.issues
      .slice(0, 5)
      .map((issue) => `${v.getDotPath(issue) ?? "(root)"}: expected ${issue.expected ?? "another value"}`)
    return excalidrawErrorCreate(op, "validation", `Invalid scene. ${details.join("; ")}`)
  }
  const ids = new Set<string>()
  for (const element of parsed.output.elements) {
    if (element.id == null) continue
    if (ids.has(element.id)) {
      return excalidrawErrorCreate(op, "validation", `Invalid scene. The element id "${element.id}" occurs twice`)
    }
    ids.add(element.id)
  }
  return createResult(parsed.output)
}
