import React, { useEffect, useState } from "react";
import { Box, Button, Collapse, Typography } from "@mui/material";
import type { editor } from "monaco-editor";
import { openDocumentationPopUp } from "../../Documentation/root";
import { defaultNsApiPage } from "../../ui/React/Documentation";
import { hasScriptExtension, isLegacyScript } from "../../Paths/ScriptFilePath";
import { ITutorial, iTutorialSteps } from "../../InteractiveTutorial";
import { dialogBoxCreate } from "../../ui/React/DialogBox";
import { insertMobileText } from "./mobileEditorActions";
import { addNsTypes, useHasUntypedNs } from "./nsTyping";
import { useScriptErrors } from "./scriptErrors";
import { mobileInstructions } from "./mobileInstructions";

interface Props {
  editor: editor.IStandaloneCodeEditor | null;
  /** RAM cost of the script, shown when it has no error. */
  ram: string;
  onSave: () => Promise<void>;
  onRun: () => Promise<void>;
  showMore: boolean;
  onToggleMore: () => void;
}

const shortcuts = ["Tab", "()", "{}", "[]", ";", "ns.", "await"] as const;

export function MobileScriptTools({ editor, ram, onSave, onRun, showMore, onToggleMore }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(mobileInstructions[0]);
  const [composing, setComposing] = useState(false);
  const [script, setScript] = useState(false);
  const errors = useScriptErrors(editor);
  const untypedNs = useHasUntypedNs(editor);

  useEffect(() => {
    if (!editor) return;
    const updateModel = () => {
      const path = editor.getModel()?.uri.path ?? "";
      setScript(hasScriptExtension(path) && !isLegacyScript(path));
      setComposing(false);
    };
    updateModel();
    const subscriptions = [
      editor.onDidChangeModel(updateModel),
      editor.onDidCompositionStart(() => setComposing(true)),
      editor.onDidCompositionEnd(() => setComposing(false)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.dispose());
  }, [editor]);

  const disabled = !editor || composing;
  // Prevent pointer actions from blurring Monaco and closing the Android keyboard.
  // Keyboard activation still uses the native button focus and click behavior.
  const keepEditorFocus = (event: React.PointerEvent) => event.preventDefault();
  const insertShortcut = (shortcut: (typeof shortcuts)[number]) => {
    if (!editor || composing) return;
    if (shortcut === "Tab") {
      editor.focus();
      editor.trigger("mobile-script-tools", "tab", null);
    } else if (["()", "{}", "[]"].includes(shortcut)) {
      insertMobileText(editor, shortcut, 1);
    } else {
      insertMobileText(editor, shortcut === "await" ? "await " : shortcut);
      // Typing the dot opens the list of functions: the button must do the same.
      if (shortcut === "ns.") editor.trigger("mobile-script-tools", "editor.action.triggerSuggest", { auto: true });
    }
  };

  const history = (action: "undo" | "redo") => {
    if (!editor || composing) return;
    editor.focus();
    editor.trigger("mobile-script-tools", action, null);
  };
  const goToError = () => {
    if (!editor || errors.length === 0) return;
    const position = { lineNumber: errors[0].line, column: errors[0].column };
    editor.setPosition(position);
    editor.revealPositionInCenter(position);
    editor.focus();
  };
  const inTutorial = ITutorial.isRunning && ITutorial.currStep === iTutorialSteps.ScriptEditorEditAndSave;
  const paste = async (replaceAll: boolean) => {
    if (!editor || composing) return;
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      dialogBoxCreate("Chrome n’a pas autorisé la lecture du presse-papiers. Accepte la demande, puis réessaie.");
      return;
    }
    if (!text) return;
    const model = editor.getModel();
    if (replaceAll && model) editor.setSelection(model.getFullModelRange());
    insertMobileText(editor, text);
  };

  return (
    <Box
      aria-label="Outils tactiles de l’éditeur"
      sx={{
        flexShrink: 0,
        borderTop: 1,
        borderColor: "primary.main",
        bgcolor: "background.paper",
        // Every row fits the screen: no button is hidden behind a horizontal scroll.
        "&& .MuiButton-root": { minWidth: 0, minHeight: 44, px: 0.25, fontSize: "0.8rem", textTransform: "none" },
      }}
    >
      <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 4rem 7rem", alignItems: "center" }}>
        {errors.length > 0 ? (
          <Button
            onClick={goToError}
            sx={{ "&&&": { justifyContent: "flex-start", textAlign: "left", color: "warning.main", px: 1 } }}
          >
            Ligne {errors[0].line} : {errors[0].message}
            {errors.length > 1 && ` (+${errors.length - 1})`}
          </Button>
        ) : (
          <Typography variant="body2" sx={{ px: 1 }}>
            {ram.replace("RAM:", "RAM :")}
          </Typography>
        )}
        <Button
          aria-expanded={open}
          aria-controls="mobile-netscript-guide"
          onPointerDown={keepEditorFocus}
          onClick={() => {
            if (!open && showMore) onToggleMore();
            setOpen((value) => !value);
          }}
        >
          {open ? "Fermer" : "Aide"}
        </Button>
        <Button
          aria-expanded={showMore}
          aria-controls="mobile-editor-more"
          onClick={() => {
            if (!showMore) setOpen(false);
            onToggleMore();
          }}
        >
          {showMore ? "Fermer" : "Plus d’outils"}
        </Button>
      </Box>
      <Box
        role="toolbar"
        aria-label="Raccourcis de saisie"
        sx={{ display: "grid", gridTemplateColumns: `repeat(${shortcuts.length}, minmax(0, 1fr))` }}
      >
        {shortcuts.map((shortcut) => (
          <Button
            key={shortcut}
            disabled={disabled || ((shortcut === "ns." || shortcut === "await") && !script)}
            onPointerDown={keepEditorFocus}
            onClick={() => insertShortcut(shortcut)}
            aria-label={shortcut === "Tab" ? "Indenter" : `Insérer ${shortcut}`}
          >
            {shortcut}
          </Button>
        ))}
      </Box>
      {untypedNs && !inTutorial && (
        <Button
          fullWidth
          disabled={disabled}
          onPointerDown={keepEditorFocus}
          onClick={() => editor && addNsTypes(editor)}
          sx={{ "&&&": { color: "warning.main" } }}
        >
          Afficher toutes les fonctions après « ns. »
        </Button>
      )}
      {inTutorial && (
        <Button fullWidth disabled={disabled} onPointerDown={keepEditorFocus} onClick={() => void paste(true)}>
          Tout remplacer par la copie
        </Button>
      )}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}>
        <Button disabled={disabled} onPointerDown={keepEditorFocus} onClick={() => history("undo")}>
          Annuler
        </Button>
        <Button disabled={disabled} onPointerDown={keepEditorFocus} onClick={() => history("redo")}>
          Rétablir
        </Button>
        <Button disabled={disabled} onPointerDown={keepEditorFocus} onClick={() => void paste(false)}>
          Coller
        </Button>
        <Button onClick={() => void onSave().catch(console.error)}>Sauver</Button>
        <Button disabled={!script} onClick={() => void onRun().catch(console.error)}>
          Exécuter
        </Button>
      </Box>
      <Collapse in={open}>
        <Box id="mobile-netscript-guide" sx={{ maxHeight: "min(28dvh, 210px)", overflowY: "auto", px: 1 }}>
          <Box
            sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, pt: 0.5 }}
            aria-label="Instructions Netscript courantes"
          >
            {mobileInstructions.map((instruction) => (
              <Button
                key={instruction.name}
                aria-pressed={selected.name === instruction.name}
                sx={selected.name === instruction.name ? { "&&&": { outline: "1px solid" } } : undefined}
                onPointerDown={keepEditorFocus}
                onClick={() => setSelected(instruction)}
              >
                {instruction.name}()
              </Button>
            ))}
          </Box>
          <Typography variant="body2" role="status">
            {selected.category} — {selected.description}
          </Typography>
          <Box
            component="pre"
            sx={{ my: 0.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "warning.main" }}
          >
            {selected.code}
          </Box>
          <Typography variant="caption" display="block">
            « ns » est la boîte à outils du jeu. « await » fait attendre la fin de la commande avant de continuer.
          </Typography>
          <Button
            disabled={disabled || !script}
            onPointerDown={keepEditorFocus}
            onClick={() => {
              if (!editor || composing) return;
              const start = selected.parameter ? selected.code.indexOf(selected.parameter) : selected.code.length;
              insertMobileText(editor, selected.code, start, start + (selected.parameter?.length ?? 0));
            }}
          >
            Insérer {selected.name}()
          </Button>
          <Button onClick={() => openDocumentationPopUp(`nsDoc/bitburner.ns.${selected.name}.md`)}>
            Aide complète
          </Button>
          <Button onClick={() => openDocumentationPopUp(defaultNsApiPage)}>Toute la documentation</Button>
          {!script && (
            <Typography variant="caption">L’insertion Netscript nécessite un fichier JS ou TS moderne.</Typography>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}
