import { createResult } from "#result"
import { excalidrawBaseUrlNormalize } from "../config/excalidrawBaseUrlNormalize.js"
import { excalidrawCollectionCreate } from "./collection/excalidrawCollectionCreate.js"
import { excalidrawCollectionDelete } from "./collection/excalidrawCollectionDelete.js"
import { excalidrawCollectionList } from "./collection/excalidrawCollectionList.js"
import { excalidrawCollectionRename } from "./collection/excalidrawCollectionRename.js"
import { excalidrawDrawingCreate } from "./drawing/excalidrawDrawingCreate.js"
import { excalidrawDrawingDelete } from "./drawing/excalidrawDrawingDelete.js"
import { excalidrawDrawingDuplicate } from "./drawing/excalidrawDrawingDuplicate.js"
import { excalidrawDrawingExport } from "./drawing/excalidrawDrawingExport.js"
import { excalidrawDrawingGet } from "./drawing/excalidrawDrawingGet.js"
import { excalidrawDrawingList } from "./drawing/excalidrawDrawingList.js"
import { excalidrawDrawingListAll } from "./drawing/excalidrawDrawingListAll.js"
import { excalidrawDrawingRestore } from "./drawing/excalidrawDrawingRestore.js"
import { excalidrawDrawingUpdate } from "./drawing/excalidrawDrawingUpdate.js"
import { excalidrawElementList } from "./element/excalidrawElementList.js"
import { excalidrawElementRemove } from "./element/excalidrawElementRemove.js"
import { excalidrawElementUpsert } from "./element/excalidrawElementUpsert.js"
import { excalidrawErrorCreate } from "./error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "./error/excalidrawResult.js"
import { type ExcalidrawClient } from "./excalidrawClient.js"
import { excalidrawFileGet } from "./file/excalidrawFileGet.js"
import { excalidrawFileOriginNormalize } from "./file/excalidrawFileOriginNormalize.js"
import { excalidrawHealthCheck } from "./health/excalidrawHealthCheck.js"
import { type ExcalidrawClientContext } from "./request/excalidrawClientContext.js"
import { type ExcalidrawFetch } from "./request/excalidrawFetch.js"

export type ExcalidrawClientCreateOptions = {
  readonly baseUrl: string
  readonly apiKey?: string
  readonly fetch?: ExcalidrawFetch
  readonly timeoutMs?: number
  readonly remoteFileOrigins?: readonly string[]
}

export function excalidrawClientCreate(options: ExcalidrawClientCreateOptions): ExcalidrawResult<ExcalidrawClient> {
  const op = "excalidrawClientCreate"
  const baseUrl = excalidrawBaseUrlNormalize(options.baseUrl)
  if (!baseUrl.success) return excalidrawErrorCreate(op, "validation", baseUrl.errorMessage)
  if (options.apiKey !== undefined && !/^exd_[A-Za-z0-9_-]+$/.test(options.apiKey)) {
    return excalidrawErrorCreate(op, "validation", "The API key is invalid, it must start with exd_")
  }
  const remoteFileOrigins: string[] = []
  for (const origin of options.remoteFileOrigins ?? []) {
    const normalized = excalidrawFileOriginNormalize(origin)
    if (!normalized.success) return excalidrawErrorCreate(op, "validation", normalized.errorMessage)
    remoteFileOrigins.push(normalized.data)
  }
  const context: ExcalidrawClientContext = {
    baseUrl: baseUrl.data,
    apiKey: options.apiKey,
    fetch: options.fetch ?? ((url, init) => fetch(url, { ...init, keepalive: false, timeout: false } as RequestInit)),
    readTimeoutMs: options.timeoutMs ?? 30_000,
    writeTimeoutMs: options.timeoutMs ?? 300_000,
    remoteFileOrigins,
  }
  const bind =
    <A extends unknown[], R>(operation: (context: ExcalidrawClientContext, ...args: A) => R) =>
    (...args: A) =>
      operation(context, ...args)

  return createResult({
    baseUrl: context.baseUrl,
    health: bind(excalidrawHealthCheck),
    drawings: {
      list: bind(excalidrawDrawingList),
      listAll: bind(excalidrawDrawingListAll),
      get: bind(excalidrawDrawingGet),
      create: bind(excalidrawDrawingCreate),
      update: bind(excalidrawDrawingUpdate),
      delete: bind(excalidrawDrawingDelete),
      restore: bind(excalidrawDrawingRestore),
      duplicate: bind(excalidrawDrawingDuplicate),
      export: bind(excalidrawDrawingExport),
    },
    elements: {
      list: bind(excalidrawElementList),
      upsert: bind(excalidrawElementUpsert),
      remove: bind(excalidrawElementRemove),
    },
    collections: {
      list: bind(excalidrawCollectionList),
      create: bind(excalidrawCollectionCreate),
      rename: bind(excalidrawCollectionRename),
      delete: bind(excalidrawCollectionDelete),
    },
    files: { get: bind(excalidrawFileGet) },
  })
}
