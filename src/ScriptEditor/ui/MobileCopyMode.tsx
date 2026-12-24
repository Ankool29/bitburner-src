import type { editor } from "monaco-editor";
import React, { useEffect, useState } from "react";
import { Box, Button, GlobalStyles, Typography } from "@mui/material";
import { ToastVariant } from "@enums";
import { SnackbarEvents } from "../../ui/React/Snackbar";
import { copyLines, deleteLines, type LineRange } from "./mobileCopy";

interface Props {
  editor: editor.IStandaloneCodeEditor;
  onClose: () => void;
}

/** A touch that moves further than this is a scroll. */
const maxTapMove = 10;

/** Choose whole lines by touching the first and the last one, then copy or cut them. */
export function MobileCopyMode({ editor, onClose }: Props): React.ReactElement {
  const [range, setRange] = useState<LineRange | null>(null);
  // After two touches the choice is complete: the next one starts a new choice.
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    const node = editor.getDomNode();
    if (!node) return;
    // Touching the code must not open the phone keyboard here.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const input = node.querySelector("textarea");
    const inputMode = input?.inputMode ?? "";
    if (input) input.inputMode = "none";
    const subscription = editor.onDidChangeModel(onClose);
    return () => {
      if (input) input.inputMode = inputMode;
      subscription.dispose();
    };
    // Only when the mode starts and ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  useEffect(() => {
    const node = editor.getDomNode();
    if (!node) return;
    let start: { x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      start = { x: event.clientX, y: event.clientY };
    };
    const onUp = (event: PointerEvent) => {
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > maxTapMove) return;
      const line = editor.getTargetAtClientPoint(event.clientX, event.clientY)?.position?.lineNumber;
      if (line === undefined) return;
      if (range && !complete) {
        setRange({ first: Math.min(range.first, line), last: Math.max(range.last, line) });
        setComplete(true);
      } else {
        setRange({ first: line, last: line });
        setComplete(false);
      }
    };
    node.addEventListener("pointerdown", onDown, true);
    node.addEventListener("pointerup", onUp, true);
    return () => {
      node.removeEventListener("pointerdown", onDown, true);
      node.removeEventListener("pointerup", onUp, true);
    };
  }, [editor, range, complete]);

  useEffect(() => {
    if (!range) return;
    const decorations = editor.createDecorationsCollection([
      {
        range: { startLineNumber: range.first, startColumn: 1, endLineNumber: range.last, endColumn: 1 },
        options: { isWholeLine: true, className: "bb-copied-line" },
      },
    ]);
    return () => decorations.clear();
  }, [editor, range]);

  const count = range ? range.last - range.first + 1 : 0;
  const countText = `${count} ligne${count > 1 ? "s" : ""}`;
  const copy = async (cut: boolean) => {
    const model = editor.getModel();
    if (!range || !model) return;
    await copyLines(model, range);
    if (cut) deleteLines(editor, range);
    SnackbarEvents.emit(
      `${countText} ${cut ? "coupée" : "copiée"}${count > 1 ? "s" : ""} : place le curseur, puis touche « Coller »`,
      ToastVariant.SUCCESS,
      4000,
    );
    onClose();
  };

  return (
    <Box role="toolbar" aria-label="Copier du code">
      <GlobalStyles styles={{ ".bb-copied-line": { backgroundColor: "rgba(255, 200, 0, 0.3)" } }} />
      <Typography sx={{ px: 1, py: 0.5 }} color="warning.main">
        {!range
          ? "Touche la première ligne à copier."
          : complete
          ? `${countText} : touche « Copier », ou une ligne pour recommencer.`
          : "Touche la dernière ligne, ou copie seulement celle-ci."}
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <Button
          onClick={() => {
            setRange({ first: 1, last: editor.getModel()?.getLineCount() ?? 1 });
            setComplete(true);
          }}
        >
          Tout choisir
        </Button>
        <Button disabled={!range} onClick={() => void copy(false)}>
          Copier
        </Button>
        <Button disabled={!range} onClick={() => void copy(true)}>
          Couper
        </Button>
        <Button onClick={onClose}>Fermer</Button>
      </Box>
    </Box>
  );
}
