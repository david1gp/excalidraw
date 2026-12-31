import { buildApplication, buildRouteMap, text_en } from "@stricli/core"
import { packageVersion } from "../packageVersion.js"
import { excalidrawCliAuthRoutes } from "./auth/excalidrawCliAuthRoutes.js"
import { excalidrawCliCollectionsRoutes } from "./collections/excalidrawCliCollectionsRoutes.js"
import { excalidrawCliConfigRoutes } from "./config/excalidrawCliConfigRoutes.js"
import { excalidrawCliDrawingsRoutes } from "./drawings/excalidrawCliDrawingsRoutes.js"
import { excalidrawCliElementsRoutes } from "./elements/excalidrawCliElementsRoutes.js"
import { excalidrawCliVersionCommand } from "./excalidrawCliVersionCommand.js"
import { excalidrawCliFilesRoutes } from "./files/excalidrawCliFilesRoutes.js"
import { excalidrawCliHealthCommand } from "./health/excalidrawCliHealthCommand.js"
import { excalidrawCliErrorFormat } from "./shared/excalidrawCliErrorFormat.js"

const usageError = (message: string) => excalidrawCliErrorFormat({ code: "usage", errorMessage: message })

export const excalidrawCliApplication = buildApplication(
  buildRouteMap({
    routes: {
      config: excalidrawCliConfigRoutes,
      auth: excalidrawCliAuthRoutes,
      drawings: excalidrawCliDrawingsRoutes,
      elements: excalidrawCliElementsRoutes,
      collections: excalidrawCliCollectionsRoutes,
      files: excalidrawCliFilesRoutes,
      health: excalidrawCliHealthCommand,
      version: excalidrawCliVersionCommand,
    },
    docs: {
      brief: "Manage Excalidraw drawings on an ExcaliDash server",
      fullDescription: [
        "Manage Excalidraw drawings on a self-hosted ExcaliDash server.",
        "",
        "Setup, once:",
        "  excalidraw config set --profile work --base-url https://excalidraw.example.com",
        "  excalidraw auth set-key < key.txt    (create the key in the ExcaliDash web UI)",
        "  excalidraw auth status",
        "",
        "Output: results are JSON on stdout. Warnings and errors are JSON lines on stderr:",
        '  {"error":{"code":"...","message":"...","statusCode":409,"currentVersion":4}}',
        "Exit code 0 on success, 1 on every failure.",
        "",
        "Settings, highest first: flags, EXCALIDRAW_BASE_URL / EXCALIDRAW_API_KEY /",
        "EXCALIDRAW_PROFILE, the --env-file, .env in the current directory, the stored profile.",
        'An argument that starts with "-" goes after "--".',
      ].join("\n"),
    },
  }),
  {
    name: "excalidraw",
    versionInfo: { currentVersion: packageVersion },
    scanner: { caseStyle: "allow-kebab-for-camel", allowArgumentEscapeSequence: true },
    documentation: { caseStyle: "convert-camel-to-kebab", disableAnsiColor: true },
    localization: {
      text: {
        ...text_en,
        noCommandRegisteredForInput: (args) => usageError(text_en.noCommandRegisteredForInput(args)),
        exceptionWhileParsingArguments: (error) =>
          usageError(text_en.exceptionWhileParsingArguments.call({}, error, false)),
        exceptionWhileRunningCommand: (error) =>
          excalidrawCliErrorFormat({
            code: "internal",
            errorMessage: error instanceof Error ? error.message : "Unexpected error",
          }),
      },
    },
  },
)
