import { buildRouteMap } from "@stricli/core"
import { excalidrawCliConfigPathCommand } from "./excalidrawCliConfigPathCommand.js"
import { excalidrawCliConfigSetCommand } from "./excalidrawCliConfigSetCommand.js"
import { excalidrawCliConfigShowCommand } from "./excalidrawCliConfigShowCommand.js"
import { excalidrawCliConfigUnsetCommand } from "./excalidrawCliConfigUnsetCommand.js"

export const excalidrawCliConfigRoutes = buildRouteMap({
  routes: {
    path: excalidrawCliConfigPathCommand,
    show: excalidrawCliConfigShowCommand,
    set: excalidrawCliConfigSetCommand,
    unset: excalidrawCliConfigUnsetCommand,
  },
  docs: { brief: "Server profiles and resolved settings" },
})
