import { Player } from "@player";
import { CONSTANTS } from "../Constants";
import { scriptCalculateOfflineProduction } from "../Script/ScriptHelpers";
import { workerScripts } from "./WorkerScripts";

/** Background pages are often slowed down to one update per minute. A longer gap means that the page was frozen. */
export const minFrozenTime = 2 * 60 * 1000;

/**
 * Phones freeze the game while another app is used. The game engine catches up by itself when it wakes up, but not the
 * scripts. Give them the same production as if the game had been closed and opened again.
 *
 * This must be called just before Engine.updateGame() handles the same number of cycles.
 * Returns the money gained by the scripts.
 */
export function processFrozenTime(numCycles: number): number {
  const time = numCycles * CONSTANTS.MilliPerCycle;
  let money = (Player.moneySourceA.hacking / Player.playtimeSinceLastAug) * time * CONSTANTS.OfflineHackingIncome;
  if (!Number.isFinite(money) || workerScripts.size === 0) money = 0;
  Player.gainMoney(money, "hacking");

  const lastUpdate = Date.now() - time;
  for (const { scriptRef } of workerScripts.values()) {
    scriptCalculateOfflineProduction(scriptRef, lastUpdate, Player.playtimeSinceLastAug);
    // updateGame() is about to count this time as online, but it has just been counted as offline.
    scriptRef.onlineRunningTime -= time / 1000;
  }
  return money;
}
