import type { editor, IDisposable } from "monaco-editor";

/** The parts of Monaco's suggest feature used below. They are not in the public API, hence the optional members. */
interface SuggestController {
  model?: SuggestModel;
  onWillInsertSuggestItem?: (listener: () => void) => IDisposable;
}
interface SuggestModel {
  _triggerState?: unknown;
  _refilterCompletionItems?: () => void;
  _doTriggerQuickSuggest?: () => void;
}

/**
 * Phone keyboards keep the word being typed in "composition" until it is finished, and Monaco waits for the end of the
 * composition to filter its suggestions. The list would then never get shorter while typing, so filter it at each letter.
 */
export function filterSuggestionsWhileComposing(
  codeEditor: editor.IStandaloneCodeEditor,
  isEnabled: () => boolean,
): IDisposable {
  let composing = false;
  const getController = () =>
    codeEditor.getContribution("editor.contrib.suggestController") as unknown as SuggestController | null;
  const subscriptions = [
    codeEditor.onDidCompositionStart(() => {
      composing = true;
    }),
    codeEditor.onDidCompositionEnd(() => {
      composing = false;
    }),
    codeEditor.onDidChangeModelContent(() => {
      if (!composing || !isEnabled() || !codeEditor.getModel()) return;
      const model = getController()?.model;
      if (!model) return;
      if (model._triggerState !== undefined) model._refilterCompletionItems?.();
      else model._doTriggerQuickSuggest?.();
    }),
  ];
  const onInsert = getController()?.onWillInsertSuggestItem?.(() => {
    if (!composing || !isEnabled()) return;
    // The keyboard still holds the unfinished word and would write it over the chosen suggestion: make it let go.
    setTimeout(() => {
      if (!composing || !codeEditor.hasTextFocus()) return;
      (document.activeElement as HTMLElement | null)?.blur();
      codeEditor.focus();
    }, 0);
  });
  if (onInsert) subscriptions.push(onInsert);
  return { dispose: () => subscriptions.forEach((subscription) => subscription.dispose()) };
}
