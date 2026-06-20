import { useEffect } from "react";

type KeyMap = {
  [key: string]: (e: KeyboardEvent) => void;
};

export function useKeyboardShortcuts(keyMap: KeyMap) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      for (const [combo, handler] of Object.entries(keyMap)) {
        const parts = combo.split("+").map(p => p.trim().toLowerCase());
        const isCtrl = parts.includes("ctrl");
        const isAlt = parts.includes("alt");
        const isShift = parts.includes("shift");
        const isMeta = parts.includes("meta");
        const key = parts[parts.length - 1];

        if (
          e.key.toLowerCase() === key &&
          e.ctrlKey === isCtrl &&
          e.altKey === isAlt &&
          e.shiftKey === isShift &&
          e.metaKey === isMeta
        ) {
          e.preventDefault();
          handler(e);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [keyMap]);
}
