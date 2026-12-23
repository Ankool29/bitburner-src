import { useEffect, useState } from "react";
import * as monaco from "monaco-editor";

export interface ScriptError {
  line: number;
  column: number;
  message: string;
}

/** Plain French explanations for the mistakes beginners make most often, by TypeScript diagnostic code. */
export function explainError(code: string, message: string): string {
  const [first, second] = Array.from(message.matchAll(/'([^']+)'/g), (match) => match[1]);
  switch (code) {
    case "1005":
      return first ? `il manque « ${first} »` : message;
    case "1002":
      return "un texte entre guillemets n’est pas refermé";
    case "1160":
      return "un texte entre accents graves (`) n’est pas refermé";
    case "1109":
      return "il manque une valeur ou une expression";
    case "1128":
      return "il y a sans doute une accolade « } » ou une parenthèse en trop";
    case "1308":
    case "1378":
      return "« await » ne marche que dans une fonction « async »";
    case "1434":
    case "1435":
      return "mot inattendu : vérifie l’orthographe et la ponctuation";
    case "2304":
      return `« ${first} » n’existe pas : vérifie l’orthographe`;
    case "2339":
      return `« ${first} » n’existe pas ici : vérifie l’orthographe`;
    case "2551":
      return `« ${first} » n’existe pas : voulais-tu écrire « ${
        message.match(/Did you mean '([^']+)'/)?.[1] ?? second
      } » ?`;
    case "2552":
      return `« ${first} » n’existe pas : voulais-tu écrire « ${second} » ?`;
    case "2554":
      return "cette commande n’a pas reçu le bon nombre de valeurs entre parenthèses";
    default:
      return message;
  }
}

/** Errors that Monaco underlines in red in the current file, from top to bottom. */
export function useScriptErrors(editor: monaco.editor.IStandaloneCodeEditor | null): ScriptError[] {
  const [errors, setErrors] = useState<ScriptError[]>([]);
  useEffect(() => {
    if (!editor) return;
    const update = () => {
      const uri = editor.getModel()?.uri;
      const markers = uri ? monaco.editor.getModelMarkers({ resource: uri }) : [];
      setErrors(
        markers
          .filter((marker) => marker.severity === monaco.MarkerSeverity.Error)
          .sort((a, b) => a.startLineNumber - b.startLineNumber || a.startColumn - b.startColumn)
          .map((marker) => ({
            line: marker.startLineNumber,
            column: marker.startColumn,
            message: explainError(
              typeof marker.code === "object" ? marker.code.value : marker.code ?? "",
              marker.message,
            ),
          })),
      );
    };
    update();
    const subscriptions = [monaco.editor.onDidChangeMarkers(update), editor.onDidChangeModel(update)];
    return () => subscriptions.forEach((subscription) => subscription.dispose());
  }, [editor]);
  return errors;
}
