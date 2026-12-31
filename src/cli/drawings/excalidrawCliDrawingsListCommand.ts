import { buildCommand } from "@stricli/core"
import {
  type ExcalidrawDrawingSortField,
  excalidrawDrawingSortFieldSchema,
} from "../../client/drawing/excalidrawDrawingSortFieldSchema.js"
import {
  type ExcalidrawSortDirection,
  excalidrawSortDirectionSchema,
} from "../../client/drawing/excalidrawSortDirectionSchema.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliClientCreate } from "../shared/excalidrawCliClientCreate.js"
import {
  type ExcalidrawCliConnectionFlagValues,
  excalidrawCliConnectionFlags,
} from "../shared/excalidrawCliConnectionFlags.js"
import { excalidrawCliFail } from "../shared/excalidrawCliFail.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"
import { excalidrawCliTextFlag } from "../shared/excalidrawCliTextFlag.js"
import { excalidrawCliWholeNumberParse } from "../shared/excalidrawCliWholeNumberParse.js"

type Flags = ExcalidrawCliConnectionFlagValues & {
  readonly search?: string
  readonly collection?: string
  readonly sort?: ExcalidrawDrawingSortField
  readonly direction?: ExcalidrawSortDirection
  readonly limit?: number
  readonly offset?: number
  readonly all: boolean
}

export const excalidrawCliDrawingsListCommand = buildCommand({
  func: async function (this: ExcalidrawCliContext, flags: Flags) {
    if (flags.all && (flags.limit !== undefined || flags.offset !== undefined)) {
      return excalidrawCliFail(this, {
        code: "usage",
        errorMessage: "--all cannot be combined with --limit or --offset",
      })
    }
    const created = await excalidrawCliClientCreate(this, flags)
    if (!created.success) return excalidrawCliFail(this, created)
    const { drawings } = created.data.client
    const options = {
      search: flags.search,
      collectionId: flags.collection,
      sortField: flags.sort,
      sortDirection: flags.direction,
    }
    const list = flags.all
      ? await drawings.listAll(options)
      : await drawings.list({ ...options, limit: flags.limit, offset: flags.offset })
    if (!list.success) return excalidrawCliFail(this, list)
    excalidrawCliJsonWrite(this, list.data)
  },
  parameters: {
    flags: {
      ...excalidrawCliConnectionFlags,
      search: excalidrawCliTextFlag("Only drawings whose name contains this text", "text"),
      collection: excalidrawCliTextFlag(
        'Only this collection: a collection id, "unfiled" or "trash" (default: everything but the trash)',
        "id",
      ),
      sort: { kind: "enum", values: excalidrawDrawingSortFieldSchema.options, optional: true, brief: "Sort field" },
      direction: {
        kind: "enum",
        values: excalidrawSortDirectionSchema.options,
        optional: true,
        brief: "Sort direction",
      },
      limit: {
        kind: "parsed",
        parse: excalidrawCliWholeNumberParse,
        optional: true,
        brief: "Page size, 1 to 200 (server default 50)",
        placeholder: "n",
      },
      offset: {
        kind: "parsed",
        parse: excalidrawCliWholeNumberParse,
        optional: true,
        brief: "Number of drawings to skip",
        placeholder: "n",
      },
      all: {
        kind: "boolean",
        default: false,
        withNegated: false,
        brief: "Fetch every page; not with --limit or --offset",
      },
    },
  },
  docs: {
    brief: "List drawings (without their scenes)",
    fullDescription:
      "Prints {drawings:[{id,name,collectionId,version,createdAt,updatedAt,...}],totalCount}. totalCount counts all matches, also those not on this page.",
  },
})
