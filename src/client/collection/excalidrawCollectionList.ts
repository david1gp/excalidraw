import * as v from "valibot"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { type ExcalidrawCollection, excalidrawCollectionSchema } from "./excalidrawCollectionSchema.js"

export function excalidrawCollectionList(
  context: ExcalidrawClientContext,
): Promise<ExcalidrawResult<ExcalidrawCollection[]>> {
  return excalidrawRequestJson(
    context,
    { op: "excalidrawCollectionList", method: "GET", path: "/collections" },
    v.array(excalidrawCollectionSchema),
  )
}
