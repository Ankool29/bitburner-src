import type { ScriptArg } from "@nsdefs";
import type { RunningScript } from "../../Script/RunningScript";
import type { Script } from "../../Script/Script";
import type { BaseServer } from "../../Server/BaseServer";
import type { PositiveInteger } from "../../types";
import { SpecialServers } from "../../Server/data/SpecialServers";
import { GetAllServers } from "../../Server/AllServers";
import { killWorkerScriptByPid } from "../../Netscript/killWorkerScript";
import { createRunningScriptInstance, startWorkerScript } from "../../NetscriptWorker";
import { formatRam } from "../formatNumber";

export type ScriptState = "running" | "paused" | "stopped";

/** What is needed to start a script again exactly as it was started. */
export interface Launch {
  threads: number;
  args: ScriptArg[];
}

export interface ScriptEntry {
  server: BaseServer;
  script: Script;
  state: ScriptState;
  running: RunningScript[];
  paused: Launch[];
}

/**
 * The game cannot freeze a script. Pausing stops it and remembers how it was started, so that it can be started again.
 * This is kept in the browser, not in the saved game, whose format stays the same as in the official version.
 */
const storageKey = "bitburner-mobile-paused-scripts";
let pausedScripts: Map<string, Launch[]> | null = null;

const pausedKey = (hostname: string, path: string) => `${hostname}:/${path}`;

function getPausedScripts(): Map<string, Launch[]> {
  if (pausedScripts) return pausedScripts;
  try {
    pausedScripts = new Map(JSON.parse(localStorage.getItem(storageKey) ?? "[]") as [string, Launch[]][]);
  } catch {
    pausedScripts = new Map();
  }
  return pausedScripts;
}

function setPaused({ server, script }: ScriptEntry, launches: Launch[]): void {
  const all = getPausedScripts();
  const key = pausedKey(server.hostname, script.filename);
  if (launches.length > 0) all.set(key, launches);
  else all.delete(key);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...all]));
  } catch (error) {
    console.error(error);
  }
}

/** Unfinished scripts that the game hides on some servers for the player to find: listing them would spoil the search. */
const isHiddenByGame = ({ server, script, state }: ScriptEntry) =>
  server.hostname !== SpecialServers.Home && state === "stopped" && /\.wip\.[jt]sx?$/.test(script.filename);

/** Every script of the player, server by server: home first, then by name. */
export function getScriptsByServer(): { server: BaseServer; entries: ScriptEntry[] }[] {
  return GetAllServers(true)
    .filter((server) => server.scripts.size > 0)
    .sort(
      (a, b) =>
        Number(b.hostname === SpecialServers.Home) - Number(a.hostname === SpecialServers.Home) ||
        a.hostname.localeCompare(b.hostname),
    )
    .map((server) => {
      const runningByPath = new Map<string, RunningScript[]>();
      for (const byPid of server.runningScriptMap.values()) {
        for (const runningScript of byPid.values()) {
          const list = runningByPath.get(runningScript.filename);
          if (list) list.push(runningScript);
          else runningByPath.set(runningScript.filename, [runningScript]);
        }
      }
      const entries = [...server.scripts.values()]
        .sort((a, b) => a.filename.localeCompare(b.filename))
        .map((script): ScriptEntry => {
          const running = runningByPath.get(script.filename) ?? [];
          const paused = getPausedScripts().get(pausedKey(server.hostname, script.filename)) ?? [];
          const state = running.length > 0 ? "running" : paused.length > 0 ? "paused" : "stopped";
          return { server, script, state, running, paused };
        })
        .filter((entry) => !isHiddenByGame(entry));
      return { server, entries };
    })
    .filter(({ entries }) => entries.length > 0);
}

/** Start a script. Returns the reason in French if it is impossible. */
function launch(server: BaseServer, script: Script, { threads, args }: Launch): string | null {
  const ram = script.getRamUsage(server.scripts);
  if (ram === null) return `${script.filename} contient une erreur. Touche « Modifier » pour la voir.`;
  if (!server.hasAdminRights) return `Tu n’as pas encore l’accès root sur ${server.hostname}.`;
  const free = server.maxRam - server.ramUsed;
  if (ram * threads > free + 0.001) {
    return `Pas assez de RAM sur ${server.hostname} : il faut ${formatRam(ram * threads)}, il reste ${formatRam(
      free,
    )}.`;
  }
  const result = createRunningScriptInstance(
    server,
    script.filename,
    { threads: threads as PositiveInteger, temporary: false, preventDuplicates: false },
    [...args],
  );
  if (!result.success) return result.message;
  result.runningScript.threads = threads as PositiveInteger;
  return startWorkerScript(result.runningScript, server) ? null : `${script.filename} n’a pas pu démarrer.`;
}

/** Start a stopped script, or start a paused one again as it was. */
export function startScript(entry: ScriptEntry): string | null {
  const launches = entry.paused.length > 0 ? entry.paused : [{ threads: 1, args: [] }];
  let problem: string | null = null;
  const remaining = launches.filter((item) => {
    const result = launch(entry.server, entry.script, item);
    problem ??= result;
    return result !== null;
  });
  // Those that could not start stay paused.
  setPaused(entry, entry.paused.length > 0 ? remaining : []);
  return problem;
}

export function stopScript(entry: ScriptEntry): void {
  setPaused(entry, []);
  for (const { pid } of entry.running) killWorkerScriptByPid(pid);
}

export function pauseScript(entry: ScriptEntry): void {
  const launches = entry.running.map(({ threads, args }) => ({ threads, args: [...args] }));
  stopScript(entry);
  setPaused(entry, launches);
}

/** Delete the file for good. Returns the reason if it is impossible. */
export function deleteScript(entry: ScriptEntry): string | null {
  stopScript(entry);
  const result = entry.server.removeFile(entry.script.filename);
  return result.res ? null : result.msg ?? "Suppression impossible.";
}
