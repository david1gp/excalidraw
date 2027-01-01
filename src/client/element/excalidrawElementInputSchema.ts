import * as v from "valibot"

const number = v.nullish(v.pipe(v.number(), v.finite()))
const string = v.nullish(v.string())

export const excalidrawElementInputSchema = v.looseObject({
  id: v.nullish(v.pipe(v.string(), v.minLength(1), v.maxLength(200))),
  type: string,
  x: number,
  y: number,
  width: number,
  height: number,
  angle: number,
  index: string,
  roughness: number,
  roundness: v.nullish(v.record(v.string(), v.unknown())),
  lineHeight: number,
  strokeColor: string,
  backgroundColor: string,
  fillStyle: string,
  strokeWidth: number,
  strokeStyle: string,
  boundElements: v.nullish(v.array(v.unknown())),
  groupIds: v.nullish(v.array(v.string())),
  frameId: string,
  seed: number,
  version: number,
  versionNonce: number,
  updated: number,
  isDeleted: v.nullish(v.boolean()),
  opacity: number,
  link: string,
  locked: v.nullish(v.boolean()),
  text: string,
  originalText: string,
  fontSize: number,
  fontFamily: v.nullish(v.union([v.pipe(v.number(), v.finite()), v.pipe(v.string(), v.maxLength(200))])),
  textAlign: string,
  verticalAlign: string,
  customData: v.nullish(v.record(v.string(), v.unknown())),
  fileId: string,
  points: v.nullish(
    v.array(v.tupleWithRest([v.pipe(v.number(), v.finite()), v.pipe(v.number(), v.finite())], v.unknown())),
  ),
})

export type ExcalidrawElementInput = v.InferOutput<typeof excalidrawElementInputSchema>
