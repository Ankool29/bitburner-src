import type { editor } from "monaco-editor";
import { openLine } from "./mobileBlocks";

export interface LineRange {
  first: number;
  last: number;
}

/** Last code copied as whole lines, to paste it as whole lines too. */
let copiedLines = "";

const splitLines = (text: string) => text.split(/\r?\n/);

/** Remove the indentation shared by all the lines, so that the code fits wherever it is pasted. */
export function removeSharedIndentation(lines: string[]): string[] {
  const indentations = lines.filter((line) => line.trim() !== "").map((line) => line.search(/\S/));
  const shared = indentations.length > 0 ? Math.min(...indentations) : 0;
  return lines.map((line) => (line.trim() === "" ? "" : line.slice(shared)));
}

export async function copyLines(model: editor.ITextModel, { first, last }: LineRange): Promise<void> {
  const lines = model.getLinesContent().slice(first - 1, last);
  copiedLines = removeSharedIndentation(lines).join("\n");
  // Without the clipboard, the code can still be pasted in another script of the game.
  await navigator.clipboard.writeText(copiedLines).catch(console.error);
}

export function deleteLines(codeEditor: editor.ICodeEditor, { first, last }: LineRange): void {
  const model = codeEditor.getModel();
  if (!model) return;
  const isLastLine = last === model.getLineCount();
  codeEditor.pushUndoStop();
  codeEditor.executeEdits("mobile-script-tools", [
    {
      range: {
        startLineNumber: isLastLine && first > 1 ? first - 1 : first,
        startColumn: isLastLine && first > 1 ? model.getLineMaxColumn(first - 1) : 1,
        endLineNumber: isLastLine ? last : last + 1,
        endColumn: isLastLine ? model.getLineMaxColumn(last) : 1,
      },
      text: "",
    },
  ]);
  codeEditor.pushUndoStop();
}

/** Text to paste. Throws if the browser refuses and nothing was copied in the game. */
export async function readCopiedText(): Promise<string> {
  try {
    return await navigator.clipboard.readText();
  } catch (error) {
    if (copiedLines === "") throw error;
    return copiedLines;
  }
}

/**
 * Paste code that was copied as whole lines on its own lines, indented like its new surroundings.
 * Returns false for any other text, which must be pasted at the cursor.
 */
export function pasteWholeLines(codeEditor: editor.IStandaloneCodeEditor, text: string): boolean {
  const lines = splitLines(text);
  if (copiedLines === "" || lines.join("\n") !== copiedLines) return false;
  const model = codeEditor.getModel();
  if (!model || !codeEditor.getSelection()?.isEmpty()) return false;
  const target = openLine(codeEditor);
  if (!target) return false;
  const { lineNumber, indentation } = target;
  const column = model.getLineMaxColumn(lineNumber);
  codeEditor.executeEdits("mobile-script-tools", [
    {
      range: { startLineNumber: lineNumber, startColumn: column, endLineNumber: lineNumber, endColumn: column },
      text: lines.map((line, index) => (index === 0 || line === "" ? line : indentation + line)).join(model.getEOL()),
      forceMoveMarkers: true,
    },
  ]);
  codeEditor.pushUndoStop();
  const end = lineNumber + lines.length - 1;
  codeEditor.setPosition({ lineNumber: end, column: model.getLineMaxColumn(end) });
  codeEditor.revealLineInCenterIfOutsideViewport(end);
  return true;
}
