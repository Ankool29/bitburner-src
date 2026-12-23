import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import type { editor } from "monaco-editor";
import { MobileScriptTools } from "../../../src/ScriptEditor/ui/MobileScriptTools";
import { insertMobileText } from "../../../src/ScriptEditor/ui/mobileEditorActions";
import { goToNextGap, insertBlock } from "../../../src/ScriptEditor/ui/mobileBlocks";
import { openDocumentationPopUp } from "../../../src/Documentation/root";

jest.mock("../../../src/ScriptEditor/ui/mobileEditorActions", () => ({ insertMobileText: jest.fn() }));
let mockErrors: { line: number; column: number; message: string }[] = [];
jest.mock("../../../src/ScriptEditor/ui/scriptErrors", () => ({ useScriptErrors: () => mockErrors }));
let mockGap = false;
jest.mock("../../../src/ScriptEditor/ui/mobileBlocks", () => ({
  codeBlocks: [{ name: "Si…", description: "Une condition.", template: "if" }],
  goToNextGap: jest.fn(),
  hasGapToFill: () => mockGap,
  insertBlock: jest.fn(),
}));
jest.mock("../../../src/ScriptEditor/ui/nsTyping", () => ({ addNsTypes: jest.fn(), useHasUntypedNs: () => false }));
jest.mock("../../../src/Documentation/root", () => ({ openDocumentationPopUp: jest.fn() }));
jest.mock("../../../src/ui/React/Documentation", () => ({ defaultNsApiPage: "nsDoc/bitburner.ns.md" }));

describe("Mobile script tools", () => {
  let container: HTMLDivElement;
  let path: string;
  let changeModel: () => void;
  let startComposition: () => void;
  let endComposition: () => void;
  let moveCursor: () => void;
  let codeEditor: editor.IStandaloneCodeEditor;
  const save = jest.fn(() => Promise.resolve());
  const run = jest.fn(() => Promise.resolve());
  const trigger = jest.fn();
  const focus = jest.fn();
  const dispose = jest.fn();

  const button = (text: string) => {
    const result = Array.from(container.querySelectorAll("button")).find((node) => node.textContent === text);
    if (!result) throw new Error(`Button ${text} not found`);
    return result;
  };
  const click = (text: string) => act(() => button(text).click());

  beforeEach(() => {
    jest.clearAllMocks();
    mockErrors = [];
    mockGap = false;
    path = "/home/test.js";
    changeModel = undefined as unknown as () => void;
    codeEditor = {
      getModel: () => ({ uri: { path } }),
      onDidChangeModel: (listener: () => void) => {
        changeModel ??= listener;
        return { dispose };
      },
      onDidCompositionStart: (listener: () => void) => {
        startComposition = listener;
        return { dispose };
      },
      onDidCompositionEnd: (listener: () => void) => {
        endComposition = listener;
        return { dispose };
      },
      onDidChangeModelContent: () => ({ dispose }),
      onDidChangeCursorSelection: (listener: () => void) => {
        moveCursor = listener;
        return { dispose };
      },
      focus,
      trigger,
    } as unknown as editor.IStandaloneCodeEditor;
    container = document.createElement("div");
    document.body.appendChild(container);
    render(false);
  });
  const render = (typing: boolean) =>
    act(() => {
      ReactDOM.render(
        <MobileScriptTools
          editor={codeEditor}
          ram="RAM: 1.70GB"
          typing={typing}
          onSave={save}
          onRun={run}
          showMore={false}
          onToggleMore={jest.fn()}
        />,
        container,
      );
    });

  afterEach(() => {
    act(() => {
      ReactDOM.unmountComponentAtNode(container);
    });
    container.remove();
  });

  it("keeps pointer focus and places the cursor inside pairs", () => {
    const pointer = new Event("pointerdown", { bubbles: true, cancelable: true });
    button("()").dispatchEvent(pointer);
    expect(pointer.defaultPrevented).toBe(true);
    click("()");
    expect(insertMobileText).toHaveBeenCalledWith(codeEditor, "()", 1);
    click("Tab");
    expect(trigger).toHaveBeenCalledWith("mobile-script-tools", "tab", null);
  });

  it("shows help before explicit insertion and selects the example parameter", () => {
    click("Aide");
    click("sleep()");
    expect(container.textContent).toContain("1000 ms = 1 seconde");
    expect(insertMobileText).not.toHaveBeenCalled();
    click("Insérer sleep()");
    expect(insertMobileText).toHaveBeenCalledWith(codeEditor, "await ns.sleep(1000);", 15, 19);
    click("Aide complète");
    expect(openDocumentationPopUp).toHaveBeenCalledWith("nsDoc/bitburner.ns.sleep.md");
  });

  it("makes the keyboard finish the word, then inserts", () => {
    jest.useFakeTimers();
    act(() => startComposition());
    expect(button("ns.").disabled).toBe(false);
    click("ns.");
    expect(insertMobileText).not.toHaveBeenCalled();
    expect(focus).toHaveBeenCalledTimes(1);
    act(() => endComposition());
    act(() => {
      jest.runAllTimers();
    });
    expect(insertMobileText).toHaveBeenCalledWith(codeEditor, "ns.");
    jest.useRealTimers();
  });

  it("inserts a block, then leads to its gaps", () => {
    jest.useFakeTimers();
    click("Blocs");
    click("Si…Une condition.");
    expect(insertBlock).toHaveBeenCalledTimes(1);
    expect(() => button("Si…Une condition.")).toThrow();
    mockGap = true;
    act(() => {
      moveCursor();
      jest.runAllTimers();
    });
    click("Trou suivant →");
    expect(goToNextGap).toHaveBeenCalledWith(codeEditor);
    jest.useRealTimers();
  });

  it.each(["/home/data.json", "/home/old.script", "/home/style.css"])(
    "disables modern Netscript examples after switching to %s",
    (filePath) => {
      path = filePath;
      act(() => changeModel());
      expect(button("ns.").disabled).toBe(true);
      expect(button("Exécuter").disabled).toBe(true);
      expect(button(";").disabled).toBe(false);
      path = "/home/new.ts";
      act(() => changeModel());
      expect(button("ns.").disabled).toBe(false);
    },
  );

  it("uses existing save/run handlers and internal documentation", () => {
    click("Sauver");
    click("Exécuter");
    click("Aide");
    click("Toute la documentation");
    expect(save).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledTimes(1);
    expect(openDocumentationPopUp).toHaveBeenCalledWith("nsDoc/bitburner.ns.md");
  });

  it("undoes and redoes through the editor history", () => {
    click("Annuler");
    expect(trigger).toHaveBeenCalledWith("mobile-script-tools", "undo", null);
    click("Rétablir");
    expect(trigger).toHaveBeenCalledWith("mobile-script-tools", "redo", null);
    expect(container.textContent).toContain("RAM : 1.70GB");
  });

  it("shows the first error instead of the RAM", () => {
    mockErrors = [{ line: 4, column: 2, message: "il manque « } »" }];
    act(() => changeModel());
    click("Aide");
    expect(container.textContent).toContain("Ligne 4 : il manque « } »");
    expect(container.textContent).not.toContain("RAM :");
  });

  it("keeps every action as a named icon while typing", () => {
    render(true);
    expect(() => button("Aide")).toThrow();
    const undo = container.querySelector<HTMLButtonElement>("button[aria-label=Annuler]");
    expect(undo?.textContent).toBe("");
    act(() => undo?.click());
    expect(trigger).toHaveBeenCalledWith("mobile-script-tools", "undo", null);
    act(() => container.querySelector<HTMLButtonElement>("button[aria-label=Sauver]")?.click());
    expect(save).toHaveBeenCalledTimes(1);
  });
});
