import { findUntypedNs } from "../../../src/ScriptEditor/ui/nsTyping";

const main = "export async function main(ns) {\n}";

describe("Functions with an untyped ns", () => {
  it.each([
    ["no comment", main, [1]],
    ["the default comment", `/** @param {NS} ns */\n${main}`, []],
    ["a long comment", `/**\n * Help.\n * @param {NS} ns The game\n */\n\n${main}`, []],
    ["a misspelled comment", `/** @param (NS) ns */\n${main}`, [2]],
    ["an unrelated comment", `/* hello */\n${main}`, [2]],
    ["a second function", `/** @param {NS} ns */\n${main}\nfunction help(ns, target) {\n}`, [4]],
    ["no ns at all", "function add(a, b) {\n}", []],
  ])("finds them with %s", (_, code, expected) => {
    expect(findUntypedNs(code)).toEqual(expected);
  });
});
