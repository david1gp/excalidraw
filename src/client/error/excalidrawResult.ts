import { type ResultOk } from "#result"
import { type ExcalidrawError } from "./excalidrawError.js"

export type ExcalidrawResult<T> = ResultOk<T> | ExcalidrawError
