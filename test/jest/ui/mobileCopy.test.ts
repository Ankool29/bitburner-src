import { removeSharedIndentation } from "../../../src/ScriptEditor/ui/mobileCopy";

describe("Copying whole lines", () => {
  it.each([
    [
      ["    if (a) {", "      b();", "    }"],
      ["if (a) {", "  b();", "}"],
    ],
    [
      ["  a();", "", "  b();"],
      ["a();", "", "b();"],
    ],
    [
      ["a();", "  b();"],
      ["a();", "  b();"],
    ],
    [
      ["", "  "],
      ["", ""],
    ],
  ])("keeps only the relative indentation of %j", (lines, expected) => {
    expect(removeSharedIndentation(lines)).toEqual(expected);
  });
});
