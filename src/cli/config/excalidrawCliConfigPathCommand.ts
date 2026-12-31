import { buildCommand } from "@stricli/core"
import { excalidrawConfigPaths } from "../../config/excalidrawConfigPaths.js"
import { type ExcalidrawCliContext } from "../excalidrawCliContext.js"
import { excalidrawCliJsonWrite } from "../shared/excalidrawCliJsonWrite.js"

export const excalidrawCliConfigPathCommand = buildCommand({
  func: function (this: ExcalidrawCliContext) {
    excalidrawCliJsonWrite(this, excalidrawConfigPaths(this.env))
  },
  parameters: {},
  docs: {
    brief: "Print where the configuration and stored keys are",
    fullDescription:
      "Prints configDirectory, configFile and credentialsDirectory ($XDG_CONFIG_HOME/excalidraw or ~/.config/excalidraw). The files need not exist yet.",
  },
})
