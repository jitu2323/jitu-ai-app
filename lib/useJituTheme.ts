"use client";

import { useCallback, useEffect, useState } from "react";

export type JituTheme = "light" | "dark";

const themeStorageKey = "jitu-ai-theme";
const themeChangeEvent = "jitu-ai-theme-change";

export function useJituTheme() {
  const [theme, setTheme] = useState<JituTheme>("light");

  useEffect(() => {
    function syncTheme() {
      const savedTheme = window.localStorage.getItem(themeStorageKey);
      const nextTheme: JituTheme = savedTheme === "dark" ? "dark" : "light";
      document.documentElement.dataset.theme = nextTheme;
      document.documentElement.dataset.themeTemplate = nextTheme === "dark" ? "midnight-graphite" : "clear-ledger";
      setTheme(nextTheme);
    }

    syncTheme();
    window.addEventListener(themeChangeEvent, syncTheme);
    window.addEventListener("storage", syncTheme);

    return () => {
      window.removeEventListener(themeChangeEvent, syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: JituTheme = theme === "light" ? "dark" : "light";
    const root = document.documentElement;
    root.dataset.themeTransition = "true";
    root.dataset.theme = nextTheme;
    root.dataset.themeTemplate = nextTheme === "dark" ? "midnight-graphite" : "clear-ledger";
    window.localStorage.setItem(themeStorageKey, nextTheme);
    setTheme(nextTheme);
    window.dispatchEvent(new Event(themeChangeEvent));
    window.setTimeout(() => {
      delete root.dataset.themeTransition;
    }, 480);
  }, [theme]);

  return { theme, toggleTheme };
}
