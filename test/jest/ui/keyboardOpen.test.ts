import { isKeyboardOpen } from "../../../src/ScriptEditor/ui/useMobileEditorViewport";

it("tells the phone keyboard from the address bar and from a rotation", () => {
  expect(isKeyboardOpen(412, 780)).toBe(false);
  expect(isKeyboardOpen(412, 724)).toBe(false);
  expect(isKeyboardOpen(412, 480)).toBe(true);
  expect(isKeyboardOpen(412, 780)).toBe(false);
  expect(isKeyboardOpen(780, 412)).toBe(false);
  expect(isKeyboardOpen(780, 160)).toBe(true);
});
