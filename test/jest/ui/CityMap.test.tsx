import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { CityName } from "@enums";
import { Cities } from "../../../src/Locations/Cities";
import type { Location } from "../../../src/Locations/Location";
import { CityMap } from "../../../src/Locations/ui/CityMap";

describe("CityMap", () => {
  let root: HTMLDivElement;
  beforeEach(() => {
    root = document.createElement("div");
    document.body.appendChild(root);
  });
  afterEach(() => {
    ReactDOM.unmountComponentAtNode(root);
    root.remove();
  });

  /** Places of the original map: each capital letter outside of the [captions] is the rank of a place. */
  const originalPlaces = (name: CityName) => {
    const city = Cities[name];
    const letters = city.asciiArt.replace(/\[[^\]]*\]/g, "").match(/[A-Z]/g) ?? [];
    return letters.map((letter) => city.locations[letter.charCodeAt(0) - 65]);
  };

  test.each(Object.values(CityName))("%s shows and opens the same places as the original map", (name) => {
    const visited: string[] = [];
    const onVisit = (location: Location) => visited.push(location.name);
    act(() => {
      ReactDOM.render(<CityMap city={Cities[name]} employers={[]} onVisit={onVisit} />, root);
    });
    const buttons = [...root.querySelectorAll<HTMLButtonElement>("button[data-place]")];
    for (const button of buttons) {
      expect(button.textContent).toContain(button.dataset.place);
      act(() => button.click());
    }
    expect(visited.sort()).toEqual([...new Set<string>(originalPlaces(name))].sort());
  });

  test("points out the current employer", () => {
    const place = originalPlaces(CityName.Sector12)[0];
    act(() => {
      ReactDOM.render(<CityMap city={Cities[CityName.Sector12]} employers={[place]} onVisit={() => undefined} />, root);
    });
    const marked = [...root.querySelectorAll<HTMLElement>("[data-place]")].filter((e) =>
      e.textContent?.includes("Ton emploi"),
    );
    expect(marked.map((e) => e.dataset.place)).toEqual([place]);
  });
});
