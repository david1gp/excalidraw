import { buildRouteMap } from "@stricli/core"
import { excalidrawCliCollectionsCreateCommand } from "./excalidrawCliCollectionsCreateCommand.js"
import { excalidrawCliCollectionsDeleteCommand } from "./excalidrawCliCollectionsDeleteCommand.js"
import { excalidrawCliCollectionsListCommand } from "./excalidrawCliCollectionsListCommand.js"
import { excalidrawCliCollectionsRenameCommand } from "./excalidrawCliCollectionsRenameCommand.js"

export const excalidrawCliCollectionsRoutes = buildRouteMap({
  routes: {
    list: excalidrawCliCollectionsListCommand,
    create: excalidrawCliCollectionsCreateCommand,
    rename: excalidrawCliCollectionsRenameCommand,
    delete: excalidrawCliCollectionsDeleteCommand,
  },
  docs: { brief: "Collections (folders) of drawings" },
})
