import { parse } from "acorn";
import { codeBlocks, indentationAfter } from "../../../src/ScriptEditor/ui/mobileBlocks";

describe("Code blocks", () => {
  it.each([
    [[], ""],
    [["export async function main(ns) {"], "  "],
    [["  while (true) { // always", ""], "    "],
    [["  const a = 1;"], "  "],
    [["  }"], "  "],
  ])("indents a block after %j", (lines, expected) => {
    expect(indentationAfter(lines, "  ")).toBe(expected);
  });

  it.each(codeBlocks.map((block) => [block.name, block.template]))("writes valid JavaScript for %s", (_, template) => {
    const code = template.replace(/\$\{\d+:([^}]*)\}/g, "$1").replace(/\$\d/g, "");
    expect(() => parse(`async (ns) => {\n${code}\n}`, { ecmaVersion: "latest" })).not.toThrow();
  });
});
