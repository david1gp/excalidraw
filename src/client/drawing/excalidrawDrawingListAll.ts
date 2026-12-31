import { createResult } from "#result"
import { type ExcalidrawResult } from "../error/excalidrawResult.js"
import { type ExcalidrawClientContext } from "../request/excalidrawClientContext.js"
import { type ExcalidrawDrawingListOptions, excalidrawDrawingList } from "./excalidrawDrawingList.js"
import { type ExcalidrawDrawingSummary } from "./excalidrawDrawingSummarySchema.js"

export type ExcalidrawDrawingListAllOptions = Omit<ExcalidrawDrawingListOptions, "limit" | "offset">

export async function excalidrawDrawingListAll(
  context: ExcalidrawClientContext,
  options: ExcalidrawDrawingListAllOptions = {},
): Promise<ExcalidrawResult<{ drawings: ExcalidrawDrawingSummary[]; totalCount: number }>> {
  // By id, because drawings that change while paging can show up twice.
  const drawings = new Map<string, ExcalidrawDrawingSummary>()
  let offset = 0
  while (true) {
    const page = await excalidrawDrawingList(context, { ...options, limit: 200, offset })
    if (!page.success) return page
    for (const drawing of page.data.drawings) drawings.set(drawing.id, drawing)
    offset += page.data.drawings.length
    if (page.data.drawings.length === 0 || offset >= page.data.totalCount) {
      return createResult({ drawings: [...drawings.values()], totalCount: page.data.totalCount })
    }
  }
}
