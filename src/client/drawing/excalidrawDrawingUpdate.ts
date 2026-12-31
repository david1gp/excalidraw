import { createResult } from "#result"
import { excalidrawElementReplace } from "../element/excalidrawElementReplace.js"
import { type ExcalidrawStoredElement } from "../element/excalidrawStoredElementSchema.js"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawScenePrepare } from "../scene/excalidrawScenePrepare.js"
import { excalidrawDrawingGet } from "./excalidrawDrawingGet.js"
import { excalidrawDrawingNameCheck } from "./excalidrawDrawingNameCheck.js"
import { excalidrawDrawingPut } from "./excalidrawDrawingPut.js"
import { type ExcalidrawDrawingSummary } from "./excalidrawDrawingSummarySchema.js"

export type ExcalidrawDrawingUpdateOptions = {
  readonly name?: string
  // A collection id, "unfiled" (or null) or "trash".
  readonly collectionId?: string | null
  // Replaces the scene. Needs `version` or `force`.
  readonly scene?: unknown
  readonly version?: number
  readonly force?: boolean
}

export async function excalidrawDrawingUpdate(
  context: ExcalidrawClientContext,
  id: string,
  options: ExcalidrawDrawingUpdateOptions,
): Promise<ExcalidrawResult<{ drawing: ExcalidrawDrawingSummary; warnings: string[] }>> {
  const op = "excalidrawDrawingUpdate"
  const { name, collectionId, scene, version, force } = options
  const checked = excalidrawIdCheck(op, "drawing", id)
  if (!checked.success) return checked
  if (name === undefined && collectionId === undefined && scene === undefined) {
    return excalidrawErrorCreate(op, "validation", "Nothing to update: give a name, a collection or a scene")
  }
  if (name !== undefined) {
    const checkedName = excalidrawDrawingNameCheck(op, name)
    if (!checkedName.success) return checkedName
  }
  if (scene !== undefined) {
    if (version === undefined && !force) {
      return excalidrawErrorCreate(op, "validation", "Replacing the scene needs a version, or force")
    }
    if (version !== undefined && force) {
      return excalidrawErrorCreate(op, "validation", "Give either a version or force, not both")
    }
    if (version !== undefined && !(Number.isInteger(version) && version >= 1)) {
      return excalidrawErrorCreate(op, "validation", "The version must be a whole number of 1 or more")
    }
  }
  const prepared = scene === undefined ? undefined : await excalidrawScenePrepare(context, op, scene, id)
  if (prepared !== undefined && !prepared.success) return prepared

  const body = {
    name,
    collectionId: collectionId === "unfiled" ? null : collectionId,
    ...prepared?.data.body,
  }
  // With `force` the write is still tied to the version just read, so that a change in between is not lost
  // unseen: it is read again, and the new scene turns it into tombstones and higher versions.
  const maxRetries = 3
  for (let attempt = 0; ; attempt++) {
    // The stored elements decide which versions the new ones need.
    let sceneFields: { elements: ExcalidrawStoredElement[]; version: number | undefined } | undefined
    if (prepared !== undefined) {
      const current = await excalidrawDrawingGet(context, id)
      if (!current.success) return current
      if (!force && current.data.version !== version) {
        return excalidrawErrorCreate(op, "conflict", `The drawing has changed, it is not at version ${version}`, {
          statusCode: 409,
          currentVersion: current.data.version,
        })
      }
      const elements = excalidrawElementReplace(current.data.elements, prepared.data.inputs)
      sceneFields = { elements, version: current.data.version }
    }

    const updated = await excalidrawDrawingPut(context, op, id, { ...body, ...sceneFields })
    if (updated.success) return createResult({ drawing: updated.data, warnings: prepared?.data.warnings ?? [] })
    if (!force || prepared === undefined || updated.code !== "conflict" || attempt >= maxRetries) return updated
  }
}
