import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { MobileTerminalKeys } from "../../../src/Terminal/ui/MobileTerminalKeys";

describe("Mobile terminal keys", () => {
  let host: HTMLDivElement;
  const handlers = { onComplete: jest.fn(), onPrevious: jest.fn(), onNext: jest.fn(), onClear: jest.fn() };
  const labels = () => Array.from(host.querySelectorAll("button")).map((button) => button.textContent);

  beforeEach(() => {
    jest.clearAllMocks();
    host = document.createElement("div");
    document.body.appendChild(host);
  });
  afterEach(() => {
    act(() => {
      ReactDOM.unmountComponentAtNode(host);
    });
    host.remove();
  });

  it("maps every named button to its command without taking the focus", () => {
    act(() => {
      ReactDOM.render(<MobileTerminalKeys {...handlers} />, host);
    });
    expect(labels()).toEqual(["Compléter", "Commande précédente", "Commande suivante", "Effacer la ligne"]);
    const buttons = Array.from(host.querySelectorAll("button"));
    for (const button of buttons) {
      const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
      act(() => {
        button.dispatchEvent(press);
        button.click();
      });
      expect(press.defaultPrevented).toBe(true);
    }
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalledTimes(1);
  });

  it("only offers to cancel while an action is running", () => {
    const cancel = jest.fn();
    act(() => {
      ReactDOM.render(<MobileTerminalKeys {...handlers} onCancelAction={cancel} />, host);
    });
    expect(labels()).toEqual(["Annuler l’action en cours"]);
    act(() => host.querySelector("button")?.click());
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
