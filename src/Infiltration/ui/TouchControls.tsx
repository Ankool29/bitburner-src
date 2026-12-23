import React from "react";
import { Box, Button, Typography } from "@mui/material";
import type { Infiltration } from "../Infiltration";
import { KEY } from "../../utils/KeyboardEventKey";
import { BackwardModel } from "../model/BackwardModel";
import { BracketModel } from "../model/BracketModel";
import { BribeModel } from "../model/BribeModel";
import { CheatCodeModel } from "../model/CheatCodeModel";
import { Cyberpunk2077Model } from "../model/Cyberpunk2077Model";
import { MinesweeperModel } from "../model/MinesweeperModel";
import { SlashModel } from "../model/SlashModel";
import { WireCuttingModel } from "../model/WireCuttingModel";
import { downArrowSymbol, leftArrowSymbol, rightArrowSymbol, upArrowSymbol } from "../utils";
import { pressKeys } from "./touchKeys";

interface TouchKey {
  key: string;
  label: string;
  name?: string;
  /** Grid columns used by the button. */
  span?: number;
}

const azerty = ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN"];
const qwerty = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function getLetterRows(): TouchKey[][] {
  const layout = navigator.language.toLowerCase().startsWith("fr") ? azerty : qwerty;
  return [
    ...layout.map((row) => Array.from(row, (letter) => ({ key: letter.toLowerCase(), label: letter }))),
    [
      { key: KEY.HYPHEN, label: "-", name: "Tiret" },
      { key: KEY.SPACE, label: "Espace", span: 3 },
    ],
  ];
}

const arrowRows: TouchKey[][] = [
  [{ key: KEY.UP_ARROW, label: upArrowSymbol, name: "Haut" }],
  [
    { key: KEY.LEFT_ARROW, label: leftArrowSymbol, name: "Gauche" },
    { key: KEY.RIGHT_ARROW, label: rightArrowSymbol, name: "Droite" },
  ],
  [{ key: KEY.DOWN_ARROW, label: downArrowSymbol, name: "Bas" }],
];

function getControls(stage: Infiltration["stage"]): { hint: string; rows: TouchKey[][]; big?: boolean } | null {
  if (stage instanceof BackwardModel) {
    return { hint: "Écris les mots affichés, espaces compris.", rows: getLetterRows() };
  }
  if (stage instanceof BracketModel) {
    const closing = [KEY.CLOSE_PARENTHESIS, KEY.CLOSE_BRACKET, KEY.CLOSE_BRACE, KEY.GREATER_THAN];
    return {
      hint: "Referme les symboles, en commençant par le dernier.",
      rows: [closing.map((key) => ({ key, label: key }))],
      big: true,
    };
  }
  if (stage instanceof BribeModel) {
    return {
      hint: "Trouve le mot gentil, puis dis-le au garde.",
      rows: [
        [
          { key: KEY.DOWN_ARROW, label: "Mot précédent" },
          { key: KEY.UP_ARROW, label: "Mot suivant" },
        ],
        [{ key: KEY.SPACE, label: "Dire ce mot" }],
      ],
    };
  }
  if (stage instanceof CheatCodeModel) return { hint: "Touche la flèche affichée.", rows: arrowRows, big: true };
  if (stage instanceof Cyberpunk2077Model) {
    return { hint: "Touche les codes de la grille dans l’ordre des cibles.", rows: [] };
  }
  if (stage instanceof MinesweeperModel) {
    return {
      hint: stage.memoryPhase ? "Retiens la place des mines." : "Touche les cases où il y avait une mine.",
      rows: [],
    };
  }
  if (stage instanceof SlashModel) {
    return {
      hint: "Attends « Distracted! », puis attaque aussitôt.",
      rows: [[{ key: KEY.SPACE, label: "Attaquer" }]],
      big: true,
    };
  }
  if (stage instanceof WireCuttingModel) {
    return {
      hint: "Coupe tous les fils demandés (red : rouge, yellow : jaune, blue : bleu, white : blanc).",
      rows: [stage.wires.map((_, index) => ({ key: `${index + 1}`, label: `${index + 1}`, name: `Fil ${index + 1}` }))],
      big: true,
    };
  }
  return null;
}

/** Touch equivalents of the keys used by the current minigame. The rules and the timers are the same. */
export function TouchControls({ state }: { state: Infiltration }): React.ReactElement | null {
  const controls = getControls(state.stage);
  if (!controls) return null;
  return (
    <Box
      role="toolbar"
      aria-label="Commandes tactiles"
      sx={{
        mt: controls.rows.length > 0 ? "auto" : 0,
        pt: 1,
        display: "grid",
        gap: "4px",
        touchAction: "none",
        userSelect: "none",
      }}
    >
      <Typography textAlign="center" color="warning.main">
        {controls.hint}
      </Typography>
      {controls.rows.map((row, index) => (
        <Box key={index} sx={{ display: "flex", justifyContent: "center", gap: "4px" }}>
          {row.map(({ key, label, name, span = 1 }) => (
            <Button
              key={key}
              aria-label={name}
              tabIndex={-1}
              // Fire as soon as the finger touches the screen, like a key press.
              onPointerDown={(event) => pressKeys(state, event, [key])}
              onContextMenu={(event) => event.preventDefault()}
              sx={{
                "&&&": {
                  flex: `${span} 1 0`,
                  // Keep the letters of short rows as wide as the others.
                  maxWidth: controls.rows.length === 4 ? `${span * 10}%` : undefined,
                  minWidth: 0,
                  minHeight: controls.big ? 72 : 52,
                  p: 0,
                  fontSize: label.length === 1 ? (controls.big ? "1.8rem" : "1.2rem") : "1rem",
                  textTransform: "none",
                },
              }}
            >
              {label}
            </Button>
          ))}
        </Box>
      ))}
    </Box>
  );
}
