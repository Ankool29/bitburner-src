import React from "react";
import { Box, Button } from "@mui/material";

interface Props {
  onComplete: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onClear: () => void;
  /** Set while a terminal action (hack, analyze...) is in progress. Same effect as Ctrl+C. */
  onCancelAction?: () => void;
}

/** Touch equivalents of Tab, Up, Down and Ctrl+C, which most phone keyboards do not have. */
export function MobileTerminalKeys({
  onComplete,
  onPrevious,
  onNext,
  onClear,
  onCancelAction,
}: Props): React.ReactElement {
  const keys = onCancelAction
    ? [{ label: "Annuler l’action en cours", onClick: onCancelAction }]
    : [
        { label: "Compléter", onClick: onComplete },
        { label: "Commande précédente", onClick: onPrevious },
        { label: "Commande suivante", onClick: onNext },
        { label: "Effacer la ligne", onClick: onClear },
      ];
  // Keep the input focused so that the phone keyboard stays open.
  const keepFocus = (event: React.SyntheticEvent) => event.preventDefault();

  return (
    <Box
      role="toolbar"
      aria-label="Touches du terminal"
      sx={{ display: "grid", gridTemplateColumns: `repeat(${keys.length}, minmax(0, 1fr))`, gap: "4px", pt: "4px" }}
    >
      {keys.map(({ label, onClick }) => (
        <Button
          key={label}
          onPointerDown={keepFocus}
          onMouseDown={keepFocus}
          onClick={onClick}
          sx={{ "&&&": { minWidth: 0, minHeight: 48, p: "2px", fontSize: "0.75rem", lineHeight: 1.25 } }}
        >
          {label}
        </Button>
      ))}
    </Box>
  );
}
