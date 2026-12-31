import { type ExcalidrawCliContext } from "./excalidrawCliContext.js"

export function excalidrawCliContextCreate(source: NodeJS.Process): ExcalidrawCliContext {
  let cwd: string | undefined
  try {
    cwd = source.cwd()
  } catch {
    // The current directory is gone, so there is no .env file to read.
  }
  return {
    cwd,
    process: source,
    env: source.env,
    stdin: source.stdin,
    stdoutIsTerminal: source.stdout.isTTY === true,
    stdoutWriteBytes: (bytes) => {
      source.stdout.write(bytes)
    },
  }
}
