import type { editor } from "monaco-editor";
import { useEffect, useState } from "react";

const nsFunction = /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\b[^(]*\(\s*ns\s*[,)]/;
const nsParam = /@param\s*\{[^}]*\bNS\s*\}\s*ns\b/;

/**
 * Lines (starting at 1) of the functions that receive `ns` without the comment giving its type. The editor cannot
 * suggest the functions of the game in them.
 */
export function findUntypedNs(code: string): number[] {
  const lines = code.split(/\r?\n/);
  return lines.flatMap((line, index) => {
    if (!nsFunction.test(line)) return [];
    let start = index - 1;
    while (start >= 0 && lines[start].trim() === "") --start;
    const end = start;
    if (end >= 0 && lines[end].trim().endsWith("*/")) {
      while (start > 0 && !lines[start].includes("/*")) --start;
      if (nsParam.test(lines.slice(start, end + 1).join("\n"))) return [];
    }
    return [index + 1];
  });
}

/** Add the missing comments as one normal edit, which can be undone. */
export function addNsTypes(codeEditor: editor.ICodeEditor): void {
  const model = codeEditor.getModel();
  if (!model) return;
  codeEditor.pushUndoStop();
  codeEditor.executeEdits(
    "mobile-script-tools",
    findUntypedNs(model.getValue()).map((line) => ({
      range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
      text: `${model.getLineContent(line).match(/^\s*/)?.[0] ?? ""}/** @param {NS} ns */${model.getEOL()}`,
      forceMoveMarkers: true,
    })),
  );
  codeEditor.pushUndoStop();
}

/** Whether a JavaScript file open in the editor has functions with an untyped `ns`. */
export function useHasUntypedNs(codeEditor: editor.IStandaloneCodeEditor | null): boolean {
  const [untyped, setUntyped] = useState(false);
  useEffect(() => {
    if (!codeEditor) return;
    const update = () => {
      const model = codeEditor.getModel();
      setUntyped(model?.getLanguageId() === "javascript" && findUntypedNs(model.getValue()).length > 0);
    };
    update();
    const subscriptions = [codeEditor.onDidChangeModel(update), codeEditor.onDidChangeModelContent(update)];
    return () => subscriptions.forEach((subscription) => subscription.dispose());
  }, [codeEditor]);
  return untyped;
}
