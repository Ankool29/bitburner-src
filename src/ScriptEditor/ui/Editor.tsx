import { filterSuggestionsWhileComposing } from "./mobileSuggestions";
import { mobileQuery as mobileLayoutQuery } from "../../ui/React/ResponsiveLayout";
import React, { useEffect, useRef } from "react";

import * as monaco from "monaco-editor";

import netscriptDefinitions from "../NetscriptDefinitions.d.ts?raw";
/**
 * We use relative paths here to:
 * - Bypass exports in @types/react's package.json
 * - Prevent TypeScript from complaining about importing a declaration file.
 */
import reactTypes from "../../../node_modules/@types/react/index.d.ts?raw";
import reactDomTypes from "../../../node_modules/@types/react-dom/index.d.ts?raw";

import { useScriptEditorContext } from "./ScriptEditorContext";
import { scriptEditor } from "../ScriptEditor";
import { Settings } from "../../Settings/Settings";
import { openScripts } from "../EditorData";
import { isUnsavedFile, saveScript } from "./utils";

interface EditorProps {
  /** Function to be ran after mounting editor */
  onMount: (editor: monaco.editor.IStandaloneCodeEditor) => void;
  /** Function to be ran every time the code is updated */
  onChange: (newCode?: string) => void;
  /** This function is called before unmounting the editor */
  onUnmount: () => void;
}

export function Editor({ onMount, onChange, onUnmount }: EditorProps) {
  const containerDiv = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const subscription = useRef<monaco.IDisposable | null>(null);

  const { options } = useScriptEditorContext();
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    if (!containerDiv.current) return;
    // Before initializing monaco editor
    scriptEditor.initialize();

    /**
     * Create models for NS API, React, and ReactDOM to make them work as extra libraries being available in the global
     * scope. We can do this by calling languageDefaults.addExtraLib in src\ScriptEditor\ScriptEditor.ts. However,
     * monaco editor has a bug that makes function definitions appear as duplicate ones. For more information, please
     * check: https://github.com/microsoft/monaco-editor/issues/3580 and https://github.com/microsoft/monaco-editor/pull/4544.
     */
    monaco.editor.createModel(
      netscriptDefinitions.replace(/^export /gm, ""),
      "typescript",
      monaco.Uri.file("netscript.d.ts"),
    );
    monaco.editor.createModel(reactTypes, "typescript", monaco.Uri.file("react.d.ts"));
    monaco.editor.createModel(reactDomTypes, "typescript", monaco.Uri.file("react-dom.d.ts"));

    // Initialize monaco editor
    editorRef.current = monaco.editor.create(containerDiv.current, {
      model: null,
      automaticLayout: true,
      language: "javascript",
      ...options,
      glyphMargin: true,
    });

    // Prefer a compact, touch-friendly editor on phones without changing desktop defaults.
    const mobileQuery = window.matchMedia(mobileLayoutQuery);
    const applyMobileEditorOptions = (): void => {
      if (!editorRef.current) return;
      if (mobileQuery.matches) {
        editorRef.current.updateOptions({
          fontSize: 13,
          minimap: { enabled: false },
          wordWrap: "on",
          scrollBeyondLastLine: false,
          // Only keep suggestions that contain the typed letters in the same order.
          suggest: { filterGraceful: false },
          padding: { top: 4, bottom: 4 },
          // Narrow margin: the width is for the code.
          lineNumbersMinChars: 2,
          lineDecorationsWidth: 4,
          folding: false,
          scrollbar: { horizontal: "hidden", verticalScrollbarSize: 12 },
        });
      } else {
        editorRef.current.updateOptions({
          fontSize: optionsRef.current.fontSize,
          minimap: optionsRef.current.minimap,
          wordWrap: optionsRef.current.wordWrap,
          scrollBeyondLastLine: true,
          suggest: { filterGraceful: true },
          padding: { top: 0, bottom: 0 },
          lineNumbersMinChars: 5,
          lineDecorationsWidth: 10,
          folding: true,
          scrollbar: { horizontal: "auto", verticalScrollbarSize: 14 },
        });
      }
    };
    applyMobileEditorOptions();
    mobileQuery.addEventListener("change", applyMobileEditorOptions);

    // Disposed together with the editor.
    filterSuggestionsWhileComposing(editorRef.current, () => mobileQuery.matches);

    // After initializing monaco editor
    onMount(editorRef.current);
    subscription.current = editorRef.current.onDidChangeModelContent(() => {
      onChange(editorRef.current?.getValue());
    });
    editorRef.current.onDidBlurEditorWidget(() => {
      if (!Settings.MonacoAutoSaveOnFocusChange) {
        return;
      }
      for (let i = 0; i < openScripts.length; ++i) {
        if (!isUnsavedFile(openScripts, i)) {
          continue;
        }
        saveScript(openScripts[i]);
      }
    });

    // Unmounting
    return () => {
      onUnmount();
      mobileQuery.removeEventListener("change", applyMobileEditorOptions);
      subscription.current?.dispose();
      monaco.editor.getModels().forEach((model) => model.dispose());
      editorRef.current?.dispose();
    };
    // this eslint ignore instruction can potentially cause unobvious bugs
    // (e.g. if `onChange` starts using a prop or state in parent component).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={containerDiv} style={{ height: "1px", minHeight: 0, width: "100%", flexGrow: 1 }} />;
}
