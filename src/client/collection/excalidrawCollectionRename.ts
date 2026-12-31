import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawIdCheck } from "../request/excalidrawIdCheck.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { excalidrawCollectionNameCheck } from "./excalidrawCollectionNameCheck.js"
import { type ExcalidrawCollection, excalidrawCollectionSchema } from "./excalidrawCollectionSchema.js"

export async function excalidrawCollectionRename(
  context: ExcalidrawClientContext,
  id: string,
  name: string,
): Promise<ExcalidrawResult<ExcalidrawCollection>> {
  const op = "excalidrawCollectionRename"
  const checkedId = excalidrawIdCheck(op, "collection", id)
  if (!checkedId.success) return checkedId
  const checkedName = excalidrawCollectionNameCheck(op, name)
  if (!checkedName.success) return checkedName
  return excalidrawRequestJson(
    context,
    { op, method: "PUT", path: `/collections/${id}`, body: { name } },
    excalidrawCollectionSchema,
  )
}
