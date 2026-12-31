import { type PromiseResult } from "#result"
import { type ExcalidrawConfigEnvironment } from "./excalidrawConfigEnvironment.js"
import { type ExcalidrawCredentialsFile, excalidrawCredentialsFileSchema } from "./excalidrawCredentialsFileSchema.js"
import { excalidrawCredentialsPath } from "./excalidrawCredentialsPath.js"
import { excalidrawJsonFileRead } from "./excalidrawJsonFileRead.js"

export async function excalidrawCredentialsRead(
  profile: string,
  env?: ExcalidrawConfigEnvironment,
): PromiseResult<ExcalidrawCredentialsFile | undefined> {
  const path = excalidrawCredentialsPath(profile, env)
  if (!path.success) return path
  return excalidrawJsonFileRead(path.data, excalidrawCredentialsFileSchema, { private: true })
}
