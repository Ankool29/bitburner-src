import React, { useEffect, useState } from "react";
import { Box, Button, Chip, Paper, TextField, Typography } from "@mui/material";
import ArticleIcon from "@mui/icons-material/Article";
import CreateIcon from "@mui/icons-material/Create";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import BedtimeIcon from "@mui/icons-material/Bedtime";
import StopIcon from "@mui/icons-material/Stop";
import { Player } from "@player";
import { ToastVariant } from "@enums";
import { killAllScripts } from "../../Netscript/killWorkerScript";
import { closeDeletedScript } from "../../ScriptEditor/ui/ScriptEditorRoot";
import { Settings } from "../../Settings/Settings";
import { convertTimeMsToTimeElapsedString } from "../../utils/StringHelperFunctions";
import { BackgroundPlayEvents, getBackgroundPlayState, setBackgroundPlay } from "../backgroundPlay";
import { formatRam } from "../formatNumber";
import { dialogBoxCreate } from "../React/DialogBox";
import { LogBoxEvents } from "../React/LogBoxManager";
import { MoneyRate } from "../React/MoneyRate";
import { useRerender } from "../React/hooks";
import { SnackbarEvents } from "../React/Snackbar";
import { Page, Router } from "../Router";
import {
  deleteScript,
  getScriptsByServer,
  type Launch,
  pauseScript,
  type ScriptEntry,
  type ScriptState,
  startScript,
  stopScript,
} from "./myScripts";

const states: Record<ScriptState, { label: string; filter: string; color: string }> = {
  running: { label: "En marche", filter: "En marche", color: "success.main" },
  paused: { label: "En pause", filter: "En pause", color: "warning.main" },
  stopped: { label: "Arrêté", filter: "Arrêtés", color: "secondary.main" },
};

/** The chosen filter is filled with its color, the others are only outlined. */
const chipSx = (selected: boolean, color: string) => ({
  "&&&": {
    borderRadius: 1,
    color: selected ? "background.default" : color,
    bgcolor: selected ? color : "transparent",
    border: 1,
    borderColor: color,
  },
  "&&& .MuiChip-label": { px: 0.75 },
});

/** Copies of the same script listed one by one; the others are only counted. */
const maxCopiesShown = 4;

const describeLaunch = ({ threads, args }: Launch) =>
  `${threads} thread${threads > 1 ? "s" : ""}${args.length > 0 ? ` · options : ${args.join(", ")}` : ""}`;

function notify(problem: string | null, success: string): void {
  if (problem) dialogBoxCreate(problem);
  else SnackbarEvents.emit(success, ToastVariant.SUCCESS, 2000);
}

function ScriptCard({ entry }: { entry: ScriptEntry }): React.ReactElement {
  const [confirming, setConfirming] = useState(false);
  const { server, script, state, running, paused } = entry;
  const name = script.filename;
  const { label, color } = states[state];

  const edit = () =>
    Router.toPage(Page.ScriptEditor, {
      files: new Map([[name, script.code]]),
      options: { vim: Settings.MonacoDefaultToVim, hostname: server.hostname },
    });
  const actions = [
    { label: "Modifier", icon: <CreateIcon />, onClick: edit },
    state === "running"
      ? {
          label: "Pause",
          icon: <PauseIcon />,
          onClick: () => {
            pauseScript(entry);
            notify(null, `${name} est en pause`);
          },
        }
      : {
          label: state === "paused" ? "Reprendre" : "Lancer",
          icon: <PlayArrowIcon />,
          onClick: () => notify(startScript(entry), `${name} est en marche`),
        },
    {
      label: "Arrêter",
      icon: <StopIcon />,
      disabled: state === "stopped",
      onClick: () => {
        stopScript(entry);
        notify(null, `${name} est arrêté`);
      },
    },
    { label: "Supprimer", icon: <DeleteForeverIcon />, onClick: () => setConfirming(true) },
  ];

  return (
    <Paper
      data-script={`${server.hostname}:/${name}`}
      sx={{ mb: 1, borderLeft: 4, borderLeftColor: color, "&&": { p: 0 } }}
    >
      <Box sx={{ px: 1, pt: 0.5 }}>
        <Box sx={{ display: "flex", gap: 1, justifyContent: "space-between", alignItems: "baseline" }}>
          <Typography sx={{ fontWeight: "bold", overflowWrap: "anywhere" }}>{name}</Typography>
          <Typography sx={{ color, whiteSpace: "nowrap" }}>
            {label}
            {running.length > 1 && ` ×${running.length}`}
          </Typography>
        </Box>
        {running.slice(0, maxCopiesShown).map((copy) => (
          <Box key={copy.pid} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
            <Typography variant="body2" color="secondary" sx={{ overflowWrap: "anywhere" }}>
              {describeLaunch(copy)} · {formatRam(copy.ramUsage * copy.threads)} ·{" "}
              {convertTimeMsToTimeElapsedString(copy.onlineRunningTime * 1000)} ·{" "}
              <MoneyRate money={copy.onlineMoneyMade / copy.onlineRunningTime} />
            </Typography>
            <Button
              startIcon={<ArticleIcon />}
              onClick={() => LogBoxEvents.emit(copy)}
              sx={{ flexShrink: 0, "&&&": { fontSize: "0.75rem", px: 1 } }}
            >
              Journal
            </Button>
          </Box>
        ))}
        {running.length > maxCopiesShown && (
          <Typography variant="body2" color="secondary">
            et {running.length - maxCopiesShown} autres
          </Typography>
        )}
        {state === "paused" && (
          <Typography variant="body2" color="secondary" sx={{ overflowWrap: "anywhere" }}>
            {paused.slice(0, maxCopiesShown).map(describeLaunch).join(" / ")}
            {paused.length > maxCopiesShown && ` et ${paused.length - maxCopiesShown} autres`}
          </Typography>
        )}
      </Box>
      {confirming ? (
        <Box sx={{ p: 1 }}>
          <Typography color="warning.main">
            Supprimer définitivement {name} de {server.hostname} ? Tu ne pourras pas le récupérer.
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, pt: 0.5 }}>
            <Button onClick={() => setConfirming(false)}>Non, le garder</Button>
            <Button
              sx={{ "&&&": { color: "warning.main" } }}
              onClick={() => {
                const problem = deleteScript(entry);
                if (!problem) closeDeletedScript(server.hostname, name);
                setConfirming(false);
                notify(problem, `${name} est supprimé`);
              }}
            >
              Oui, supprimer
            </Button>
          </Box>
        </Box>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", pt: 0.5 }}>
          {actions.map(({ label, icon, disabled, onClick }) => (
            <Button
              key={label}
              disabled={disabled}
              onClick={onClick}
              sx={{
                "&&&": {
                  flexDirection: "column",
                  minWidth: 0,
                  minHeight: 44,
                  p: 0.25,
                  fontSize: "0.72rem",
                  lineHeight: 1.2,
                  opacity: disabled ? 0.35 : 1,
                  "& svg": { fontSize: "1.3rem" },
                },
              }}
            >
              {icon}
              {label}
            </Button>
          ))}
        </Box>
      )}
    </Paper>
  );
}

function BackgroundPlayButton(): React.ReactElement {
  const rerender = useRerender();
  useEffect(() => BackgroundPlayEvents.subscribe(rerender), [rerender]);
  const state = getBackgroundPlayState();
  return (
    <Box sx={{ mt: 1 }}>
      <Button
        fullWidth
        aria-pressed={state !== "off"}
        startIcon={<BedtimeIcon />}
        onClick={() => setBackgroundPlay(state === "off")}
        sx={state === "off" ? undefined : { "&&&": { color: "warning.main" } }}
      >
        Continuer en arrière-plan : {state === "off" ? "non" : "oui"}
      </Button>
      <Typography variant="body2" color="secondary">
        {state === "off"
          ? "Garde tes scripts en marche quand tu changes d’appli. Use plus de batterie et coupe la musique des autres applis."
          : state === "on"
          ? "Actif. Laisse la notification « Bitburner » ouverte : la mettre en pause arrête ce mode."
          : "Interrompu par une autre appli : il reprendra dès que tu toucheras le jeu."}
      </Typography>
    </Box>
  );
}

/** Phone page listing every script of the player, where it is and whether it is running. */
export function MyScriptsPage({ serverName }: { serverName?: string }): React.ReactElement {
  const [filter, setFilter] = useState<ScriptState | null>(null);
  const [search, setSearch] = useState(serverName ?? "");
  const [confirmStopAll, setConfirmStopAll] = useState(false);

  const groups = getScriptsByServer();
  const all = groups.flatMap(({ entries }) => entries);
  const count = (state: ScriptState) => all.filter((entry) => entry.state === state).length;
  const query = search.trim().toLowerCase();
  const visible = groups
    .map(({ server, entries }) => ({
      server,
      entries: entries.filter(
        (entry) =>
          (filter === null || entry.state === filter) &&
          (server.hostname.toLowerCase().includes(query) || entry.script.filename.toLowerCase().includes(query)),
      ),
    }))
    .filter(({ entries }) => entries.length > 0);

  if (all.length === 0) {
    return (
      <Typography sx={{ mt: 2 }}>
        Tu n’as pas encore de script. Dans le terminal, tape <code>nano</code> suivi d’un nom, par exemple :{" "}
        <code>nano essai.js</code>
      </Typography>
    );
  }
  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, my: 1 }} role="group" aria-label="Filtrer par état">
        <Chip
          label={`Tous ${all.length}`}
          sx={chipSx(filter === null, "primary.main")}
          onClick={() => setFilter(null)}
        />
        {(["running", "paused", "stopped"] as const).map((state) => (
          <Chip
            key={state}
            label={`${states[state].filter} ${count(state)}`}
            onClick={() => setFilter(filter === state ? null : state)}
            sx={chipSx(filter === state, states[state].color)}
          />
        ))}
      </Box>
      {(all.length > 6 || search !== "") && (
        <TextField
          fullWidth
          size="small"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Chercher un script ou un serveur"
          inputProps={{ autoCapitalize: "none", autoCorrect: "off", spellCheck: false }}
          sx={{ mb: 1 }}
        />
      )}
      {visible.length === 0 && <Typography>Aucun script ne correspond.</Typography>}
      {visible.map(({ server, entries }) => (
        <Box key={server.hostname} component="section" aria-label={server.hostname}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mt: 1, mb: 0.5 }}>
            <Typography sx={{ "&&&": { fontSize: "1.15rem" } }}>Sur {server.hostname}</Typography>
            <Typography variant="body2" color="secondary">
              RAM {formatRam(server.ramUsed)} / {formatRam(server.maxRam)}
            </Typography>
          </Box>
          {entries.map((entry) => (
            <ScriptCard key={entry.script.filename} entry={entry} />
          ))}
        </Box>
      ))}
      <Typography variant="body2" color="secondary" sx={{ mt: 1 }}>
        Tous les scripts ensemble :{" "}
        <MoneyRate money={Player.scriptProdSinceLastAug / (Player.playtimeSinceLastAug / 1000) || 0} />
      </Typography>
      <BackgroundPlayButton />
      {count("running") > 1 &&
        (confirmStopAll ? (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, mt: 1 }}>
            <Button onClick={() => setConfirmStopAll(false)}>Non, les laisser</Button>
            <Button
              sx={{ "&&&": { color: "warning.main" } }}
              onClick={() => {
                killAllScripts();
                setConfirmStopAll(false);
              }}
            >
              Oui, tout arrêter
            </Button>
          </Box>
        ) : (
          <Button fullWidth startIcon={<StopIcon />} sx={{ mt: 1 }} onClick={() => setConfirmStopAll(true)}>
            Arrêter tous les scripts
          </Button>
        ))}
    </>
  );
}
