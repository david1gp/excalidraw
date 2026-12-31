import { buildRouteMap } from "@stricli/core"
import { excalidrawCliElementsListCommand } from "./excalidrawCliElementsListCommand.js"
import { excalidrawCliElementsRemoveCommand } from "./excalidrawCliElementsRemoveCommand.js"
import { excalidrawCliElementsUpsertCommand } from "./excalidrawCliElementsUpsertCommand.js"

export const excalidrawCliElementsRoutes = buildRouteMap({
  routes: {
    list: excalidrawCliElementsListCommand,
    upsert: excalidrawCliElementsUpsertCommand,
    remove: excalidrawCliElementsRemoveCommand,
  },
  docs: { brief: "Single elements of a drawing" },
})
