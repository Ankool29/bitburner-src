import type { ScriptFilePath } from "../../../src/Paths/ScriptFilePath";
import { GetServerOrThrow } from "../../../src/Server/AllServers";
import {
  deleteScript,
  getScriptsByServer,
  pauseScript,
  startScript,
  stopScript,
} from "../../../src/ui/ActiveScripts/myScripts";
import { fixDoImportIssue, initGameEnvironment, setupBasicTestingEnvironment } from "../Utilities";

fixDoImportIssue();
initGameEnvironment();

const path = "loop.js" as ScriptFilePath;
const entry = () => {
  const found = getScriptsByServer()
    .flatMap(({ entries }) => entries)
    .find(({ script }) => script.filename === path);
  if (!found) throw new Error("Script not found");
  return found;
};

describe("My scripts", () => {
  beforeEach(() => {
    setupBasicTestingEnvironment();
    localStorage.clear();
    const home = GetServerOrThrow("home");
    home.writeToScriptFile(path, "export async function main(ns) { while (true) await ns.sleep(1000); }");
  });

  it("starts, pauses, resumes and stops a script with the same options", () => {
    expect(entry().state).toBe("stopped");
    expect(startScript(entry())).toBeNull();
    expect(entry().state).toBe("running");

    pauseScript(entry());
    entry().paused[0].args.push("n00dles");
    expect(entry()).toMatchObject({ state: "paused", running: [], paused: [{ threads: 1, args: ["n00dles"] }] });
    expect(startScript(entry())).toBeNull();
    expect(entry()).toMatchObject({ state: "running", paused: [] });
    expect(entry().running[0].args).toEqual(["n00dles"]);

    stopScript(entry());
    expect(entry()).toMatchObject({ state: "stopped", paused: [] });
  });

  it("keeps a script paused when there is not enough RAM", () => {
    startScript(entry());
    pauseScript(entry());
    entry().server.maxRam = 1;
    expect(startScript(entry())).toContain("Pas assez de RAM sur home");
    expect(entry().state).toBe("paused");
  });

  it("does not reveal the unfinished scripts hidden by the game", () => {
    const foodnstuff = GetServerOrThrow("foodnstuff");
    foodnstuff.writeToScriptFile("secret.wip.js" as ScriptFilePath, "");
    foodnstuff.writeToScriptFile("mine.js" as ScriptFilePath, "");
    const listed = getScriptsByServer().flatMap(({ entries }) => entries.map(({ script }) => script.filename));
    expect(listed).toContain("mine.js");
    expect(listed.filter((name) => name.includes(".wip."))).toEqual([]);
  });

  it("deletes a running script", () => {
    startScript(entry());
    expect(deleteScript(entry())).toBeNull();
    expect(() => entry()).toThrow();
  });
});
