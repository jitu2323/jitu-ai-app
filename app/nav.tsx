"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = [
  { href: "/", label: "JITU AI" },
  { href: "/chat", label: "AI Chat" },
  { href: "/post", label: "Post Studio" },
  { href: "/reply", label: "Reply AI" },
  { href: "/write", label: "Writing Lab" },
  { href: "/camera", label: "AI Vision" },
  { href: "/scanner", label: "Scanner" },
  { href: "/phone", label: "Phone Check" },
  { href: "/ledger", label: "Ledger" },
  { href: "/retail", label: "Retail OS" },
  { href: "/orders", label: "Orders" },
  { href: "/shop", label: "My Business" },
  { href: "/integrations", label: "Integrations" },
  { href: "/moderator", label: "Page Moderator" },
];

type Theme = "light" | "dark";

export default function Nav() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("jitu-ai-theme");
    const initialTheme: Theme = saved === "dark" ? "dark" : "light";
    // Hydrate the persisted preference after the client mounts to avoid SSR mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(initialTheme);
    document.documentElement.dataset.theme = initialTheme;
  }, []);

  function toggleTheme() {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("jitu-ai-theme", nextTheme);
  }

  return (
    <nav aria-label="Main navigation">
      {links.map((l, index) => (
        <Link key={l.href} href={l.href} className={index === 0 ? "nav-brand" : ""}>
          {index === 0 && <span className="nav-brand-mark" aria-hidden="true">J</span>}
          {l.label}
        </Link>
      ))}
      <button
        type="button"
        className="theme-toggle"
        onClick={toggleTheme}
        aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
        aria-pressed={theme === "dark"}
        title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      >
        <span className="theme-toggle-icon" aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
        <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>
      </button>
    </nav>
  );
}
