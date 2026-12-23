import { explainError } from "../../../src/ScriptEditor/ui/scriptErrors";

describe("Script error explanations", () => {
  it.each([
    ["1005", "'}' expected.", "il manque « } »"],
    ["2304", "Cannot find name 'targe'.", "« targe » n’existe pas : vérifie l’orthographe"],
    [
      "2552",
      "Cannot find name 'targe'. Did you mean 'target'?",
      "« targe » n’existe pas : voulais-tu écrire « target » ?",
    ],
    [
      "2551",
      "Property 'hak' does not exist on type 'NS'. Did you mean 'hack'?",
      "« hak » n’existe pas : voulais-tu écrire « hack » ?",
    ],
    ["9999", "Something else.", "Something else."],
  ])("explains %s", (code, message, expected) => {
    expect(explainError(code, message)).toBe(expected);
  });
});
