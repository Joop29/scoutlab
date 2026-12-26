import { parseSeed } from "./seed";

test.each([
  ["42", 42],
  ["0", 0],
  ["4294967295", 4294967295],
  ["4294967296", null],
  ["99999999999", null],
  ["abc", null],
  ["-1", null],
  ["1.5", null],
  ["1e3", null],
  ["", null],
  [null, null],
])("parseSeed(%s) is %s", (raw, want) => {
  expect(parseSeed(raw)).toBe(want);
});
