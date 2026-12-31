import * as v from "valibot"
import { excalidrawErrorCreate } from "../error/excalidrawErrorCreate.js"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { excalidrawRequestJson } from "../request/excalidrawRequestJson.js"
import { type ExcalidrawDrawingList, excalidrawDrawingListSchema } from "./excalidrawDrawingListSchema.js"
import {
  type ExcalidrawDrawingSortField,
  excalidrawDrawingSortFieldSchema,
} from "./excalidrawDrawingSortFieldSchema.js"
import { type ExcalidrawSortDirection, excalidrawSortDirectionSchema } from "./excalidrawSortDirectionSchema.js"

export type ExcalidrawDrawingListOptions = {
  readonly search?: string
  // A collection id, "unfiled" (or null) or "trash". Without it: everything except the trash.
  readonly collectionId?: string | null
  readonly sortField?: ExcalidrawDrawingSortField
  readonly sortDirection?: ExcalidrawSortDirection
  // 1 to 200, the server's default is 50.
  readonly limit?: number
  readonly offset?: number
}

export async function excalidrawDrawingList(
  context: ExcalidrawClientContext,
  options: ExcalidrawDrawingListOptions = {},
): Promise<ExcalidrawResult<ExcalidrawDrawingList>> {
  const op = "excalidrawDrawingList"
  const { search, collectionId, sortField, sortDirection, limit, offset } = options
  if (limit !== undefined && !(Number.isInteger(limit) && limit >= 1 && limit <= 200)) {
    return excalidrawErrorCreate(op, "validation", "The limit must be a whole number from 1 to 200")
  }
  if (offset !== undefined && !(Number.isInteger(offset) && offset >= 0)) {
    return excalidrawErrorCreate(op, "validation", "The offset must be a whole number of 0 or more")
  }
  if (sortField !== undefined && !v.is(excalidrawDrawingSortFieldSchema, sortField)) {
    const values = excalidrawDrawingSortFieldSchema.options.join(", ")
    return excalidrawErrorCreate(op, "validation", `The sort field must be one of ${values}`)
  }
  if (sortDirection !== undefined && !v.is(excalidrawSortDirectionSchema, sortDirection)) {
    const values = excalidrawSortDirectionSchema.options.join(", ")
    return excalidrawErrorCreate(op, "validation", `The sort direction must be one of ${values}`)
  }
  const collection = collectionId === null || collectionId === "unfiled" ? "null" : collectionId
  return excalidrawRequestJson(
    context,
    {
      op,
      method: "GET",
      path: "/drawings",
      query: { search, collectionId: collection, sortField, sortDirection, limit, offset },
    },
    excalidrawDrawingListSchema,
  )
}
