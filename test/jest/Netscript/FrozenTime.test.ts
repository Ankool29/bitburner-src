import { Player } from "@player";
import { processFrozenTime } from "../../../src/Netscript/FrozenTime";
import { workerScripts } from "../../../src/Netscript/WorkerScripts";
import { updateOnlineScriptTimes } from "../../../src/NetscriptWorker";
import {
  getWorkerScriptAndNS,
  fixDoImportIssue,
  initGameEnvironment,
  setupBasicTestingEnvironment,
} from "../Utilities";

fixDoImportIssue();
initGameEnvironment();

describe("Time during which the phone froze the game", () => {
  const cycles = (10 * 60 * 1000) / 200;

  beforeEach(() => {
    setupBasicTestingEnvironment();
    workerScripts.clear();
    Player.money = 0;
    Player.playtimeSinceLastAug = 60 * 60 * 1000;
    Player.moneySourceA.hacking = 3600;
  });

  it("gives the official offline income, and counts the time as offline only", () => {
    const { ws } = getWorkerScriptAndNS();
    workerScripts.set(ws.pid, ws);
    const script = ws.scriptRef;
    script.onlineRunningTime = 100;
    script.offlineRunningTime = 0;
    // 1$ per second during 600 seconds, at 75%.
    expect(processFrozenTime(cycles)).toBeCloseTo(450);
    expect(Player.money).toBeCloseTo(450);
    updateOnlineScriptTimes(cycles);
    expect(script.onlineRunningTime).toBeCloseTo(100);
    expect(script.offlineRunningTime).toBeCloseTo(600, 0);
  });

  it("gives nothing without a running script", () => {
    expect(processFrozenTime(cycles)).toBe(0);
    expect(Player.money).toBe(0);
  });
});
