import { expect, test } from "bun:test"
import { excalidrawEnvFileParse } from "../src/config/excalidrawEnvFileParse.js"

test("reads quotes, comments, export and empty values", () => {
  const result = excalidrawEnvFileParse(
    [
      "\uFEFF# comment",
      "",
      "export A=plain # trailing",
      'B="double # kept" # trailing',
      "C='single'",
      "D = spaced#kept",
      "E=",
      "F= # only a comment",
    ].join("\r\n"),
  )
  expect(result.success && result.data).toEqual({
    A: "plain",
    B: "double # kept",
    C: "single",
    D: "spaced#kept",
    E: "",
    F: "",
  })
})

test.each(["no equals sign", "1BAD=value", 'A="unclosed', "A='a' b", "export "])(
  "rejects the bad line %j and names its number without the content",
  (line) => {
    const result = excalidrawEnvFileParse(`OK=1\n${line}`)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.errorMessage).toContain("line 2")
    expect(result.errorMessage).not.toContain(line)
  },
)
