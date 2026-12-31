#!/usr/bin/env -S bun --config=/dev/null --no-env-file --no-install --tsconfig-override=/dev/null
// The flags above keep files of the current directory out of the CLI: bunfig.toml (preload) and tsconfig.json or
// jsconfig.json (paths) would run their code, and .env could set proxy, TLS or debug variables that expose the key.
import { excalidrawCliContextCreate } from "./cli/excalidrawCliContextCreate.js"
import { excalidrawCliRun } from "./cli/excalidrawCliRun.js"

// A reader that stops early, like `| head`, is no reason for a stack trace.
process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code !== "EPIPE") throw error
  process.exit()
})

await excalidrawCliRun(process.argv.slice(2), excalidrawCliContextCreate(process))
