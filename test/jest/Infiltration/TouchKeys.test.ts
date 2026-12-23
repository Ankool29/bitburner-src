import type React from "react";
import type { Infiltration } from "../../../src/Infiltration/Infiltration";
import { keysToSelect, pressKeys } from "../../../src/Infiltration/ui/touchKeys";

class FakePointerEvent {
  constructor(public isTrusted: boolean) {}
  preventDefault = jest.fn();
}

describe("Infiltration touch keys", () => {
  const original = globalThis.PointerEvent;
  beforeAll(() => {
    globalThis.PointerEvent = FakePointerEvent as unknown as typeof PointerEvent;
  });
  afterAll(() => {
    globalThis.PointerEvent = original;
  });
  const touch = (nativeEvent: unknown) => ({ nativeEvent } as React.PointerEvent);
  const makeState = () => {
    const state = { stage: { onKey: jest.fn() }, onFailure: jest.fn() };
    return { state, infiltration: state as unknown as Infiltration };
  };

  it("moves to a cell, then selects it", () => {
    expect(keysToSelect({ x: 0, y: 2 }, 2, 1)).toEqual(["ArrowRight", "ArrowRight", "ArrowUp", " "]);
    expect(keysToSelect({ x: 1, y: 1 }, 1, 1)).toEqual([" "]);
  });

  it("sends real touches to the stage", () => {
    const { state, infiltration } = makeState();
    pressKeys(infiltration, touch(new FakePointerEvent(true)), ["a", " "]);
    expect(state.stage.onKey.mock.calls.map(([event]) => (event as { key: string }).key)).toEqual(["a", " "]);
    expect(state.onFailure).not.toHaveBeenCalled();
  });

  it("stops when a key ends the minigame", () => {
    const { state, infiltration } = makeState();
    const next = { onKey: jest.fn() };
    state.stage.onKey.mockImplementation(() => (state.stage = next));
    pressKeys(infiltration, touch(new FakePointerEvent(true)), ["a", "b"]);
    expect(next.onKey).not.toHaveBeenCalled();
  });

  it.each([
    ["an event created by a script", new FakePointerEvent(false)],
    ["a fake object", { isTrusted: true }],
  ])("punishes %s", (_, nativeEvent) => {
    const { state, infiltration } = makeState();
    pressKeys(infiltration, touch(nativeEvent), ["a"]);
    expect(state.stage.onKey).not.toHaveBeenCalled();
    expect(state.onFailure).toHaveBeenCalledWith({ automated: true });
  });
});
