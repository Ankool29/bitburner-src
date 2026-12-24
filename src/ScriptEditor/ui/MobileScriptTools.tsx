import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Collapse, Typography } from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RedoIcon from "@mui/icons-material/Redo";
import SaveIcon from "@mui/icons-material/Save";
import UndoIcon from "@mui/icons-material/Undo";
import type { editor } from "monaco-editor";
import { openDocumentationPopUp } from "../../Documentation/root";
import { defaultNsApiPage } from "../../ui/React/Documentation";
import { hasScriptExtension, isLegacyScript } from "../../Paths/ScriptFilePath";
import { ITutorial, iTutorialSteps } from "../../InteractiveTutorial";
import { dialogBoxCreate } from "../../ui/React/DialogBox";
import { codeBlocks, goToNextGap, hasGapToFill, insertBlock } from "./mobileBlocks";
import { insertMobileText } from "./mobileEditorActions";
import { MobileCopyMode } from "./MobileCopyMode";
import { pasteWholeLines, readCopiedText } from "./mobileCopy";
import { addNsTypes, useHasUntypedNs } from "./nsTyping";
import { useScriptErrors } from "./scriptErrors";
import { mobileInstructions } from "./mobileInstructions";

interface Props {
  editor: editor.IStandaloneCodeEditor | null;
  /** RAM cost of the script, shown when it has no error. */
  ram: string;
  /** The phone keyboard is open: use as little room as possible. */
  typing: boolean;
  onSave: () => Promise<void>;
  onRun: () => Promise<void>;
  showMore: boolean;
  onToggleMore: () => void;
}

/** Shorten a long error; touching it still leads to the right line. */
const twoLines = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: "2",
  overflow: "hidden",
  fontSize: "0.72rem",
  lineHeight: 1.2,
} as const;

const shortcuts = ["Tab", "()", "{}", "[]", ";", "ns.", "await"] as const;

export function MobileScriptTools({ editor, ram, typing, onSave, onRun, showMore, onToggleMore }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(mobileInstructions[0]);
  const [copying, setCopying] = useState(false);
  const [showBlocks, setShowBlocks] = useState(false);
  const [gapToFill, setGapToFill] = useState(false);
  const composing = useRef(false);
  const [script, setScript] = useState(false);
  const errors = useScriptErrors(editor);
  const untypedNs = useHasUntypedNs(editor);

  useEffect(() => {
    if (!editor) return;
    const updateModel = () => {
      const path = editor.getModel()?.uri.path ?? "";
      setScript(hasScriptExtension(path) && !isLegacyScript(path));
      composing.current = false;
    };
    // Monaco updates its own state in the same events: read it just after.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const updateGap = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setGapToFill(hasGapToFill(editor)), 0);
    };
    updateModel();
    const subscriptions = [
      editor.onDidChangeModel(updateModel),
      editor.onDidCompositionStart(() => {
        composing.current = true;
      }),
      editor.onDidCompositionEnd(() => {
        composing.current = false;
      }),
      editor.onDidChangeModel(updateGap),
      editor.onDidChangeModelContent(updateGap),
      editor.onDidChangeCursorSelection(updateGap),
    ];
    return () => {
      clearTimeout(timer);
      subscriptions.forEach((subscription) => subscription.dispose());
    };
  }, [editor]);

  const disabled = !editor;
  /**
   * Phone keyboards hold the word being typed until it is finished, and would write it again over any change made in the
   * meantime. Make the keyboard let go of the word first, so that the buttons always work.
   */
  const afterTyping = (action: () => void) => {
    if (!editor) return;
    if (!composing.current) {
      action();
      return;
    }
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    editor.focus();
    setTimeout(action, 0);
  };
  // Prevent pointer actions from blurring Monaco and closing the Android keyboard.
  // Keyboard activation still uses the native button focus and click behavior.
  const keepEditorFocus = (event: React.PointerEvent) => event.preventDefault();
  const insertShortcut = (shortcut: (typeof shortcuts)[number]) => {
    if (!editor) return;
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
    if (!editor) return;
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
    if (!editor) return;
    let text = "";
    try {
      text = await readCopiedText();
    } catch {
      dialogBoxCreate("Chrome n’a pas autorisé la lecture du presse-papiers. Accepte la demande, puis réessaie.");
      return;
    }
    if (!text) return;
    const model = editor.getModel();
    if (replaceAll && model) editor.setSelection(model.getFullModelRange());
    if (!pasteWholeLines(editor, text)) insertMobileText(editor, text);
  };

  const actions = [
    { label: "Annuler", icon: <UndoIcon />, disabled, onClick: () => afterTyping(() => history("undo")) },
    { label: "Rétablir", icon: <RedoIcon />, disabled, onClick: () => afterTyping(() => history("redo")) },
    {
      label: "Copier",
      icon: <ContentCopyIcon />,
      disabled,
      onClick: () =>
        afterTyping(() => {
          if (showMore) onToggleMore();
          setOpen(false);
          setShowBlocks(false);
          setCopying(true);
        }),
    },
    { label: "Coller", icon: <ContentPasteIcon />, disabled, onClick: () => afterTyping(() => void paste(false)) },
    { label: "Sauver", icon: <SaveIcon />, disabled: false, onClick: () => void onSave().catch(console.error) },
    { label: "Exécuter", icon: <PlayArrowIcon />, disabled: !script, onClick: () => void onRun().catch(console.error) },
  ];
  // The same icons are shown with their names while the keyboard is closed, so that they are easy to learn.
  const actionButtons = actions.map(({ label, icon, disabled, onClick }) => (
    <Button
      key={label}
      aria-label={label}
      disabled={disabled}
      onPointerDown={keepEditorFocus}
      onClick={onClick}
      sx={{ "&&&": { flexDirection: "column", fontSize: "0.72rem", lineHeight: 1.2, "& svg": { fontSize: "1.3rem" } } }}
    >
      {icon}
      {!typing && label}
    </Button>
  ));

  const panelSx = {
    flexShrink: 0,
    borderTop: 1,
    borderColor: "primary.main",
    bgcolor: "background.paper",
    // Every row fits the screen: no button is hidden behind a horizontal scroll.
    position: "relative",
    "&& .MuiButton-root": {
      minWidth: 0,
      minHeight: typing ? 38 : 44,
      p: 0.25,
      fontSize: "0.8rem",
      textTransform: "none",
    },
  } as const;
  if (copying && editor) {
    return (
      <Box aria-label="Outils tactiles de l’éditeur" sx={panelSx}>
        <MobileCopyMode editor={editor} onClose={() => setCopying(false)} />
      </Box>
    );
  }

  return (
    <Box aria-label="Outils tactiles de l’éditeur" sx={panelSx}>
      {showBlocks && (
        <Box
          id="mobile-code-blocks"
          role="group"
          aria-label="Blocs de code"
          className="bb-scroll-region"
          sx={{
            // Over the code, so that the editor does not move while choosing.
            position: "absolute",
            left: 0,
            right: 0,
            bottom: "100%",
            zIndex: 10,
            maxHeight: "min(calc(var(--mobile-editor-height, 100dvh) * 0.5), 320px)",
            overflowY: "auto",
            bgcolor: "background.paper",
            borderTop: 1,
            borderColor: "primary.main",
          }}
        >
          {codeBlocks.map((block) => (
            <Button
              key={block.name}
              fullWidth
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setShowBlocks(false);
                afterTyping(() => editor && insertBlock(editor, block));
              }}
              sx={{ "&&&": { display: "block", textAlign: "left", px: 1, py: 0.5 } }}
            >
              {block.name}
              <Typography
                component="span"
                sx={{ "&&&": { display: "block", fontSize: "0.75rem", lineHeight: 1.3 } }}
                color="secondary"
              >
                {block.description}
              </Typography>
            </Button>
          ))}
        </Box>
      )}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: typing ? "minmax(0, 1fr) repeat(6, 38px)" : "minmax(0, 1fr) 4rem 7rem",
          alignItems: "center",
        }}
      >
        {gapToFill ? (
          <Button
            onPointerDown={keepEditorFocus}
            onClick={() =>
              afterTyping(() => {
                if (!editor) return;
                goToNextGap(editor);
                // The gaps can also end without any change in the text or the cursor.
                setGapToFill(hasGapToFill(editor));
              })
            }
            sx={{ "&&&": { color: "warning.main" } }}
          >
            Trou suivant →
          </Button>
        ) : errors.length > 0 ? (
          <Button
            onPointerDown={keepEditorFocus}
            onClick={goToError}
            sx={{ "&&&": { justifyContent: "flex-start", textAlign: "left", color: "warning.main", px: 1 } }}
          >
            <Box component="span" sx={typing ? twoLines : undefined}>
              Ligne {errors[0].line} : {errors[0].message}
              {errors.length > 1 && ` (+${errors.length - 1})`}
            </Box>
          </Button>
        ) : (
          <Typography variant="body2" sx={{ px: 1 }}>
            {ram.replace("RAM:", "RAM :")}
          </Typography>
        )}
        {typing ? (
          actionButtons
        ) : (
          <>
            <Button
              aria-expanded={open}
              aria-controls="mobile-netscript-guide"
              onPointerDown={keepEditorFocus}
              onClick={() => {
                if (!open && showMore) onToggleMore();
                setShowBlocks(false);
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
                setShowBlocks(false);
                onToggleMore();
              }}
            >
              {showMore ? "Fermer" : "Plus d’outils"}
            </Button>
          </>
        )}
      </Box>
      <Box
        role="toolbar"
        aria-label="Raccourcis de saisie"
        sx={{ display: "grid", gridTemplateColumns: `repeat(${shortcuts.length + 1}, minmax(0, 1fr))` }}
      >
        {shortcuts.map((shortcut) => (
          <Button
            key={shortcut}
            disabled={disabled || ((shortcut === "ns." || shortcut === "await") && !script)}
            onPointerDown={keepEditorFocus}
            onClick={() => afterTyping(() => insertShortcut(shortcut))}
            aria-label={shortcut === "Tab" ? "Indenter" : `Insérer ${shortcut}`}
          >
            {shortcut}
          </Button>
        ))}
        <Button
          disabled={disabled || !script}
          aria-expanded={showBlocks}
          aria-controls="mobile-code-blocks"
          onPointerDown={keepEditorFocus}
          onClick={() => {
            if (showMore) onToggleMore();
            setOpen(false);
            setShowBlocks((value) => !value);
          }}
          // Outlined while the list is open: touching it again closes the list.
          sx={{ "&&&": { color: "warning.main", boxShadow: showBlocks ? "inset 0 0 0 2px currentColor" : undefined } }}
        >
          Blocs
        </Button>
      </Box>
      {untypedNs && !inTutorial && (
        <Button
          fullWidth
          disabled={disabled}
          onPointerDown={keepEditorFocus}
          onClick={() => afterTyping(() => editor && addNsTypes(editor))}
          sx={{ "&&&": { color: "warning.main" } }}
        >
          Afficher toutes les fonctions après « ns. »
        </Button>
      )}
      {inTutorial && (
        <Button
          fullWidth
          disabled={disabled}
          onPointerDown={keepEditorFocus}
          onClick={() => afterTyping(() => void paste(true))}
        >
          Tout remplacer par la copie
        </Button>
      )}
      {!typing && <Box sx={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))" }}>{actionButtons}</Box>}
      <Collapse in={open && !typing}>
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
              if (!editor) return;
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
