import type { editor } from "monaco-editor";

export interface CodeBlock {
  name: string;
  /** What the block is for, in plain French for beginners. */
  description: string;
  /** Monaco snippet: ${1:text} is a gap to fill, $0 is where the cursor ends. */
  template: string;
}

export const codeBlocks: CodeBlock[] = [
  {
    name: "Si…",
    description: "Faire quelque chose seulement si la condition est vraie.",
    template: "if (${1:condition}) {\n\t$0\n}",
  },
  {
    name: "Si… sinon…",
    description: "Choisir entre deux actions.",
    template: "if (${1:condition}) {\n\t$2\n} else {\n\t$0\n}",
  },
  {
    name: "Répéter sans fin",
    description: "Recommencer toujours. La pause évite de bloquer le jeu.",
    template: "while (true) {\n\t$1\n\tawait ns.sleep(${2:1000});\n}$0",
  },
  {
    name: "Répéter plusieurs fois",
    description: "Recommencer un nombre de fois choisi. i compte les tours à partir de 0.",
    template: "for (let i = 0; i < ${1:10}; i++) {\n\t$0\n}",
  },
  {
    name: "Pour chaque élément d’une liste",
    description: "Faire la même chose avec chaque élément, par exemple chaque serveur.",
    template: "for (const ${1:serveur} of ${2:serveurs}) {\n\t$0\n}",
  },
  {
    name: "Créer une valeur fixe",
    description: "Donner un nom à une valeur qui ne changera pas.",
    template: "const ${1:nom} = ${2:valeur};$0",
  },
  {
    name: "Créer une valeur qui change",
    description: "Donner un nom à une valeur que tu modifieras plus tard.",
    template: "let ${1:compteur} = ${2:0};$0",
  },
  {
    name: "Créer une liste",
    description: "Ranger plusieurs valeurs sous un seul nom.",
    template: 'const ${1:serveurs} = ["${2:n00dles}", "${3:foodnstuff}"];$0',
  },
  {
    name: "Afficher un message",
    description: "Écrire dans le terminal, pratique pour vérifier une valeur.",
    template: 'ns.tprint(${1:"message"});$0',
  },
  {
    name: "Créer une fonction",
    description: "Donner un nom à des instructions pour les réutiliser.",
    template: "function ${1:calculer}(${2:valeur}) {\n\treturn ${3:valeur};\n}$0",
  },
  {
    name: "Écrire une note",
    description: "Une ligne que le jeu ignore, pour t’expliquer ton code.",
    template: "// ${1:note}$0",
  },
];

/** Monaco's snippet feature. It is not in the public API, hence the optional members. */
interface SnippetController {
  insert?: (template: string) => void;
  isInSnippet?: () => boolean;
}

const getController = (codeEditor: editor.ICodeEditor) =>
  codeEditor.getContribution("snippetController2") as unknown as SnippetController | null;

/** Whether a block still has gaps to fill around the cursor. */
export function hasGapToFill(codeEditor: editor.ICodeEditor): boolean {
  return getController(codeEditor)?.isInSnippet?.() ?? false;
}

export function goToNextGap(codeEditor: editor.ICodeEditor): void {
  codeEditor.focus();
  codeEditor.trigger("mobile-script-tools", "jumpToNextSnippetPlaceholder", null);
}

/** Indentation expected on a new line placed after the given lines. */
export function indentationAfter(previousLines: string[], unit: string): string {
  const previous = previousLines.findLast((line) => line.trim() !== "");
  if (previous === undefined) return "";
  const indentation = previous.match(/^\s*/)?.[0] ?? "";
  return /[{([]\s*(\/\/.*)?$/.test(previous) ? indentation + unit : indentation;
}

/** Prepare an indented line for new code: the current one if it is empty, otherwise a new one below. */
export function openLine(codeEditor: editor.ICodeEditor): { lineNumber: number; indentation: string } | null {
  const model = codeEditor.getModel();
  const position = codeEditor.getPosition();
  if (!model || !position) return null;

  const line = position.lineNumber;
  const content = model.getLineContent(line);
  const isEmpty = content.trim() === "";
  const { insertSpaces, indentSize } = model.getOptions();
  const lines = model.getLinesContent().slice(0, isEmpty ? line - 1 : line);
  const indentation = indentationAfter(lines, insertSpaces ? " ".repeat(indentSize) : "\t");
  const end = model.getLineMaxColumn(line);

  codeEditor.focus();
  codeEditor.pushUndoStop();
  if (!isEmpty || content !== indentation) {
    codeEditor.executeEdits("mobile-script-tools", [
      {
        range: { startLineNumber: line, startColumn: isEmpty ? 1 : end, endLineNumber: line, endColumn: end },
        text: isEmpty ? indentation : model.getEOL() + indentation,
        forceMoveMarkers: true,
      },
    ]);
  }
  const lineNumber = isEmpty ? line : line + 1;
  codeEditor.setPosition({ lineNumber, column: model.getLineMaxColumn(lineNumber) });
  return { lineNumber, indentation };
}

/** Write a block on its own line. */
export function insertBlock(codeEditor: editor.IStandaloneCodeEditor, block: CodeBlock): void {
  const controller = getController(codeEditor);
  if (!controller?.insert || !openLine(codeEditor)) return;
  controller.insert(block.template);
  const cursor = codeEditor.getPosition();
  if (cursor) codeEditor.revealPositionInCenterIfOutsideViewport(cursor);
}
