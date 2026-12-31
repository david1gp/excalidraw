import { buildRouteMap } from "@stricli/core"
import { excalidrawCliAuthSetKeyCommand } from "./excalidrawCliAuthSetKeyCommand.js"
import { excalidrawCliAuthStatusCommand } from "./excalidrawCliAuthStatusCommand.js"

export const excalidrawCliAuthRoutes = buildRouteMap({
  routes: { setKey: excalidrawCliAuthSetKeyCommand, status: excalidrawCliAuthStatusCommand },
  docs: { brief: "API keys" },
})
