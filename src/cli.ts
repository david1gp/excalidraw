#!/usr/bin/env -S bun --config=/dev/null --no-env-file --no-install --tsconfig-override=/dev/null
import { excalidrawCliContextCreate } from "./cli/excalidrawCliContextCreate.js"
import { excalidrawCliRun } from "./cli/excalidrawCliRun.js"

process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code !== "EPIPE") throw error
  process.exit()
})

await excalidrawCliRun(process.argv.slice(2), excalidrawCliContextCreate(process))
