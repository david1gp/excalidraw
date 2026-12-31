import { type excalidrawCollectionCreate } from "./collection/excalidrawCollectionCreate.js"
import { type excalidrawCollectionDelete } from "./collection/excalidrawCollectionDelete.js"
import { type excalidrawCollectionList } from "./collection/excalidrawCollectionList.js"
import { type excalidrawCollectionRename } from "./collection/excalidrawCollectionRename.js"
import { type excalidrawDrawingCreate } from "./drawing/excalidrawDrawingCreate.js"
import { type excalidrawDrawingDelete } from "./drawing/excalidrawDrawingDelete.js"
import { type excalidrawDrawingDuplicate } from "./drawing/excalidrawDrawingDuplicate.js"
import { type excalidrawDrawingExport } from "./drawing/excalidrawDrawingExport.js"
import { type excalidrawDrawingGet } from "./drawing/excalidrawDrawingGet.js"
import { type excalidrawDrawingList } from "./drawing/excalidrawDrawingList.js"
import { type excalidrawDrawingListAll } from "./drawing/excalidrawDrawingListAll.js"
import { type excalidrawDrawingRestore } from "./drawing/excalidrawDrawingRestore.js"
import { type excalidrawDrawingUpdate } from "./drawing/excalidrawDrawingUpdate.js"
import { type excalidrawElementList } from "./element/excalidrawElementList.js"
import { type excalidrawElementRemove } from "./element/excalidrawElementRemove.js"
import { type excalidrawElementUpsert } from "./element/excalidrawElementUpsert.js"
import { type excalidrawFileGet } from "./file/excalidrawFileGet.js"
import { type excalidrawHealthCheck } from "./health/excalidrawHealthCheck.js"
import { type ExcalidrawClientContext } from "./request/excalidrawClientContext.js"

// An operation without its first parameter, the client context.
type Bound<T> = T extends (context: ExcalidrawClientContext, ...args: infer A) => infer R ? (...args: A) => R : never

export type ExcalidrawClient = {
  readonly baseUrl: string
  readonly health: Bound<typeof excalidrawHealthCheck>
  readonly drawings: {
    readonly list: Bound<typeof excalidrawDrawingList>
    readonly listAll: Bound<typeof excalidrawDrawingListAll>
    readonly get: Bound<typeof excalidrawDrawingGet>
    readonly create: Bound<typeof excalidrawDrawingCreate>
    readonly update: Bound<typeof excalidrawDrawingUpdate>
    readonly delete: Bound<typeof excalidrawDrawingDelete>
    readonly restore: Bound<typeof excalidrawDrawingRestore>
    readonly duplicate: Bound<typeof excalidrawDrawingDuplicate>
    readonly export: Bound<typeof excalidrawDrawingExport>
  }
  readonly elements: {
    readonly list: Bound<typeof excalidrawElementList>
    readonly upsert: Bound<typeof excalidrawElementUpsert>
    readonly remove: Bound<typeof excalidrawElementRemove>
  }
  readonly collections: {
    readonly list: Bound<typeof excalidrawCollectionList>
    readonly create: Bound<typeof excalidrawCollectionCreate>
    readonly rename: Bound<typeof excalidrawCollectionRename>
    readonly delete: Bound<typeof excalidrawCollectionDelete>
  }
  readonly files: {
    readonly get: Bound<typeof excalidrawFileGet>
  }
}
