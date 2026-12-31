import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { excalidrawCollectionNameCheck } from "./excalidrawCollectionNameCheck.js"
import { type ExcalidrawCollection, excalidrawCollectionSchema } from "./excalidrawCollectionSchema.js"

export async function excalidrawCollectionCreate(
  context: ExcalidrawClientContext,
  name: string,
): Promise<ExcalidrawResult<ExcalidrawCollection>> {
  const op = "excalidrawCollectionCreate"
  const checked = excalidrawCollectionNameCheck(op, name)
  if (!checked.success) return checked
  return excalidrawRequestJson(
    context,
    { op, method: "POST", path: "/collections", body: { name } },
    excalidrawCollectionSchema,
  )
}
