import { homedir } from "node:os"
import { join } from "node:path"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"

export type ExcalidrawConfigPaths = {
  readonly configDirectory: string
  readonly configFile: string
  readonly credentialsDirectory: string
}

export function excalidrawConfigPaths(env: ExcalidrawConfigEnvironment = process.env): ExcalidrawConfigPaths {
  const configHome = env.XDG_CONFIG_HOME || join(env.HOME || homedir(), ".config")
  const configDirectory = join(configHome, "excalidraw")
  return {
    configDirectory,
    configFile: join(configDirectory, "config.json"),
    credentialsDirectory: join(configDirectory, "credentials"),
  }
}
