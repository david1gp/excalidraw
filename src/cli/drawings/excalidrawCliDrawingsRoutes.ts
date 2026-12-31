import { buildRouteMap } from "@stricli/core"
import { excalidrawCliDrawingsCreateCommand } from "./excalidrawCliDrawingsCreateCommand.js"
import { excalidrawCliDrawingsDeleteCommand } from "./excalidrawCliDrawingsDeleteCommand.js"
import { excalidrawCliDrawingsDuplicateCommand } from "./excalidrawCliDrawingsDuplicateCommand.js"
import { excalidrawCliDrawingsExportCommand } from "./excalidrawCliDrawingsExportCommand.js"
import { excalidrawCliDrawingsGetCommand } from "./excalidrawCliDrawingsGetCommand.js"
import { excalidrawCliDrawingsListCommand } from "./excalidrawCliDrawingsListCommand.js"
import { excalidrawCliDrawingsRestoreCommand } from "./excalidrawCliDrawingsRestoreCommand.js"
import { excalidrawCliDrawingsUpdateCommand } from "./excalidrawCliDrawingsUpdateCommand.js"

export const excalidrawCliDrawingsRoutes = buildRouteMap({
  routes: {
    list: excalidrawCliDrawingsListCommand,
    get: excalidrawCliDrawingsGetCommand,
    create: excalidrawCliDrawingsCreateCommand,
    update: excalidrawCliDrawingsUpdateCommand,
    delete: excalidrawCliDrawingsDeleteCommand,
    restore: excalidrawCliDrawingsRestoreCommand,
    duplicate: excalidrawCliDrawingsDuplicateCommand,
    export: excalidrawCliDrawingsExportCommand,
  },
  docs: { brief: "Whole drawings" },
})
