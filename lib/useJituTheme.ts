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
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem(themeStorageKey, nextTheme);
    setTheme(nextTheme);
    window.dispatchEvent(new Event(themeChangeEvent));
  }, [theme]);

  return { theme, toggleTheme };
}
