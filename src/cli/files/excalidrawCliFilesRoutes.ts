import { buildRouteMap } from "@stricli/core"
import { excalidrawCliFilesGetCommand } from "./excalidrawCliFilesGetCommand.js"

export const excalidrawCliFilesRoutes = buildRouteMap({
  routes: { get: excalidrawCliFilesGetCommand },
  docs: { brief: "Images of drawings" },
})
