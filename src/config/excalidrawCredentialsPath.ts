import { join } from "node:path"
import * as v from "valibot"
import { createResult, createResultError, type Result } from "#result"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { excalidrawConfigPaths } from "./excalidrawConfigPaths.js"
import { excalidrawProfileNameSchema } from "./excalidrawProfileNameSchema.js"

export function excalidrawCredentialsPath(profile: string, env?: ExcalidrawConfigEnvironment): Result<string> {
  const op = "excalidrawCredentialsPath"
  if (!v.is(excalidrawProfileNameSchema, profile)) {
    return createResultError(op, "Invalid profile name: use letters, digits, '.', '_' and '-'")
  }
  return createResult(join(excalidrawConfigPaths(env).credentialsDirectory, `${profile}.json`))
}
