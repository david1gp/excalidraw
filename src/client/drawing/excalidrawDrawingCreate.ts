import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { excalidrawScenePrepare } from "../scene/excalidrawScenePrepare.js"
import { excalidrawDrawingNameCheck } from "./excalidrawDrawingNameCheck.js"
import { type ExcalidrawDrawingSummary, excalidrawDrawingSummarySchema } from "./excalidrawDrawingSummarySchema.js"

export type ExcalidrawDrawingCreateOptions = {
  readonly name?: string
  // A collection id, "unfiled" (or null) or "trash".
  readonly collectionId?: string | null
  // A parsed .excalidraw file or { elements, appState, files }. Without it the drawing is empty.
  readonly scene?: unknown
}

export async function excalidrawDrawingCreate(
  context: ExcalidrawClientContext,
  options: ExcalidrawDrawingCreateOptions = {},
): Promise<ExcalidrawResult<{ drawing: ExcalidrawDrawingSummary; warnings: string[] }>> {
  const op = "excalidrawDrawingCreate"
  const { name, collectionId, scene } = options
  if (name !== undefined) {
    const checked = excalidrawDrawingNameCheck(op, name)
    if (!checked.success) return checked
  }
  const prepared = scene === undefined ? undefined : await excalidrawScenePrepare(context, op, scene)
  if (prepared !== undefined && !prepared.success) return prepared

  const created = await excalidrawRequestJson(
    context,
    {
      op,
      method: "POST",
      path: "/drawings",
      body: {
        name,
        collectionId: collectionId === "unfiled" ? null : collectionId,
        ...prepared?.data.body,
        preview: null,
      },
    },
    excalidrawDrawingSummarySchema,
  )
  if (!created.success) return created
  // The answer repeats the whole scene, which callers do not need back.
  const { elements, appState, files, preview, ...drawing } = created.data as Record<string, unknown>
  return createResult({ drawing: drawing as ExcalidrawDrawingSummary, warnings: prepared?.data.warnings ?? [] })
}
