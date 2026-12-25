import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { FactionDiscovery, FactionName } from "@enums";
import { Player } from "@player";
import { Factions } from "../../../src/Faction/Factions";
import { MobileFactions } from "../../../src/Faction/ui/MobileFactions";
import { initGameEnvironment, setupBasicTestingEnvironment } from "../Utilities";

initGameEnvironment();

describe("MobileFactions", () => {
  let root: HTMLDivElement;
  beforeEach(() => {
    setupBasicTestingEnvironment();
    root = document.createElement("div");
    document.body.appendChild(root);
  });
  afterEach(() => {
    ReactDOM.unmountComponentAtNode(root);
    root.remove();
  });

  const card = (name: FactionName) => root.querySelector(`[data-faction="${name}"]`)?.textContent ?? "";

  test("writes what the desktop page only shows on hover", () => {
    const joined = Factions[FactionName.CyberSec];
    const invited = Factions[FactionName.Sector12];
    const rumored = Factions[FactionName.Volhaven];
    rumored.discovery = FactionDiscovery.known;
    act(() => {
      ReactDOM.render(
        <MobileFactions joined={[joined]} invited={[invited]} rumored={[rumored]} rerender={() => undefined} />,
        root,
      );
    });

    expect(card(FactionName.CyberSec)).toContain("Travail : piratage");
    for (const enemy of invited.getInfo().enemies) expect(card(FactionName.Sector12)).toContain(enemy);
    expect(invited.getInfo().enemies.length).toBeGreaterThan(0);
    for (const condition of rumored.getInfo().inviteReqs) {
      expect(card(FactionName.Volhaven)).toContain(condition.toString());
    }
  });

  test("a click made by a script does not join a faction", () => {
    const invited = Factions[FactionName.Sector12];
    invited.alreadyInvited = true;
    act(() => {
      ReactDOM.render(<MobileFactions joined={[]} invited={[invited]} rumored={[]} rerender={() => undefined} />, root);
    });
    act(() => root.querySelector<HTMLButtonElement>(`[data-faction="${invited.name}"] button`)?.click());
    expect(Player.factions).not.toContain(invited.name);
  });
});
