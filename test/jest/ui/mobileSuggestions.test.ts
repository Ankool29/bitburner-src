import type { editor } from "monaco-editor";
import { filterSuggestionsWhileComposing } from "../../../src/ScriptEditor/ui/mobileSuggestions";

describe("Suggestions while a phone keyboard is composing", () => {
  const listeners = new Map<string, () => void>();
  const fire = (name: string) => listeners.get(name)?.();
  const model = {
    _triggerState: {} as unknown,
    _refilterCompletionItems: jest.fn(),
    _doTriggerQuickSuggest: jest.fn(),
  };
  const on = (name: string) => (listener: () => void) => {
    listeners.set(name, listener);
    return { dispose: () => listeners.delete(name) };
  };
  const codeEditor = {
    onDidCompositionStart: on("start"),
    onDidCompositionEnd: on("end"),
    onDidChangeModelContent: on("change"),
    getModel: () => ({}),
    getContribution: () => ({ model }),
  } as unknown as editor.IStandaloneCodeEditor;

  beforeEach(() => {
    jest.clearAllMocks();
    model._triggerState = {};
  });

  it("filters at each letter, and only while composing", () => {
    const subscription = filterSuggestionsWhileComposing(codeEditor, () => true);
    fire("change");
    expect(model._refilterCompletionItems).not.toHaveBeenCalled();
    fire("start");
    fire("change");
    fire("change");
    expect(model._refilterCompletionItems).toHaveBeenCalledTimes(2);
    model._triggerState = undefined;
    fire("change");
    expect(model._doTriggerQuickSuggest).toHaveBeenCalledTimes(1);
    fire("end");
    fire("change");
    expect(model._doTriggerQuickSuggest).toHaveBeenCalledTimes(1);
    subscription.dispose();
    expect(listeners.size).toBe(0);
  });

  it("does nothing on desktop", () => {
    filterSuggestionsWhileComposing(codeEditor, () => false);
    fire("start");
    fire("change");
    expect(model._refilterCompletionItems).not.toHaveBeenCalled();
  });
});
