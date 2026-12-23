import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { InstallButton } from "../../../src/GameOptions/ui/InstallButton";

describe("Install button", () => {
  const original = window.matchMedia;
  beforeAll(() => {
    // A phone: every media query matches.
    window.matchMedia = ((media: string) => ({
      matches: true,
      media,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })) as unknown as typeof window.matchMedia;
  });
  afterAll(() => {
    window.matchMedia = original;
  });

  it("only appears while the browser offers the installation, and uses the offer once", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    act(() => {
      ReactDOM.render(<InstallButton />, host);
    });
    expect(host.querySelector("button")).toBeNull();

    const prompt = jest.fn(() => Promise.resolve());
    window.bitburnerInstallPrompt = Object.assign(new Event("beforeinstallprompt"), { prompt });
    act(() => {
      window.dispatchEvent(new Event("bitburner-install-change"));
    });
    expect(host.textContent).toContain("Installer sur l’écran d’accueil");
    act(() => host.querySelector("button")?.click());
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(host.querySelector("button")).toBeNull();
    act(() => {
      ReactDOM.unmountComponentAtNode(host);
    });
  });
});
