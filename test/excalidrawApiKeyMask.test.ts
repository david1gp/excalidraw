import { expect, test } from "bun:test"
import { excalidrawApiKeyMask } from "../src/config/excalidrawApiKeyMask.js"

test.each([
  ["exd_abcdEFGH12345678_topSecret", "exd_abcd…"],
  ["exd_ab_dEFGH12345678_topSecret", "exd_ab_d…"],
  ["exd_shortKey_topSecret", "exd_shor…"],
  ["exd_topSecretWithoutSeparator", "exd_…"],
  ["exd_a_topSecret", "exd_…"],
  ["topSecret", "exd_…"],
])("masks %s without showing the secret", (apiKey, expected) => {
  expect(excalidrawApiKeyMask(apiKey)).toBe(expected)
})
