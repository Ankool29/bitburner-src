import { useEffect, useRef, useState } from "react";

/** Tallest visible height seen for each width, i.e. without the phone keyboard. */
const fullHeights = new Map<number, number>();

/** A phone keyboard takes much more room than the address bar of the browser. */
export function isKeyboardOpen(width: number, height: number): boolean {
  const key = Math.round(width);
  const fullHeight = Math.max(fullHeights.get(key) ?? 0, height);
  fullHeights.set(key, fullHeight);
  return height < fullHeight * 0.75;
}

/**
 * Keep the editor inside the visible viewport without recreating its Monaco model.
 * `typing` is true while the phone keyboard is open for the code: everything else then makes room for it.
 */
export function useMobileEditorViewport(enabled: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const root = rootRef.current;
        if (!root) return;
        const height = viewport?.height ?? window.innerHeight;
        root.style.setProperty("--mobile-editor-height", `${height}px`);
        root.style.setProperty("--mobile-editor-top", `${viewport?.offsetTop ?? 0}px`);
        const keyboardOpen = isKeyboardOpen(viewport?.width ?? window.innerWidth, height);
        // The search field of the tabs also opens the keyboard, but the tabs must then stay visible.
        setTyping(enabled && keyboardOpen && !(document.activeElement instanceof HTMLInputElement));
      });
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
    };
  }, [enabled]);

  // Read by the global styles, which hide the navigation.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-bb-typing", typing);
    return () => document.documentElement.removeAttribute("data-bb-typing");
  }, [typing]);

  return { rootRef, typing };
}
