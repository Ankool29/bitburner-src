import type React from "react";
import type { Infiltration } from "../Infiltration";
import { KEY } from "../../utils/KeyboardEventKey";

/**
 * Send the keys that a touch stands for to the current stage, exactly as if they had been typed.
 * Touches made by scripts are punished in the same way as keys typed by scripts.
 */
export function pressKeys(state: Infiltration, event: React.PointerEvent, keys: string[]): void {
  const nativeEvent = event.nativeEvent;
  if (!(nativeEvent instanceof PointerEvent) || !nativeEvent.isTrusted) {
    state.onFailure({ automated: true });
    return;
  }
  nativeEvent.preventDefault();
  const stage = state.stage;
  for (const key of keys) {
    // The previous key may have ended the minigame.
    if (state.stage !== stage) return;
    stage.onKey({ key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false });
  }
}

/** Keys that move a grid cursor to a cell and select it. */
export function keysToSelect(from: { x: number; y: number }, x: number, y: number): string[] {
  const horizontal = x > from.x ? KEY.RIGHT_ARROW : KEY.LEFT_ARROW;
  const vertical = y > from.y ? KEY.DOWN_ARROW : KEY.UP_ARROW;
  return [
    ...new Array<string>(Math.abs(x - from.x)).fill(horizontal),
    ...new Array<string>(Math.abs(y - from.y)).fill(vertical),
    KEY.SPACE,
  ];
}
