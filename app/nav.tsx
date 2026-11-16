"use client";

import Link from "next/link";
import { Fragment } from "react";
import { useJituTheme } from "../lib/useJituTheme";
import ModernFlowMark from "../components/brand/ModernFlowMark";
import AuthControls from "./auth-controls";
import InstallAppButton from "./install-app-button";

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

export default function Nav() {
  const { theme, toggleTheme } = useJituTheme();

  return (
    <nav aria-label="Main navigation">
      {links.map((l, index) => (
        <Fragment key={l.href}>
          <Link href={l.href} className={index === 0 ? "nav-brand" : ""}>
            {index === 0 && <ModernFlowMark size={30} className="nav-brand-mark" />}
            {l.label}
          </Link>
          {index === 0 && <InstallAppButton />}
        </Fragment>
      ))}
      <button
        type="button"
        className="theme-toggle"
        onClick={toggleTheme}
        aria-label={theme === "light" ? "Switch to Midnight Graphite theme" : "Switch to Clear Ledger theme"}
        aria-pressed={theme === "dark"}
        title={theme === "light" ? "Switch to Midnight Graphite theme" : "Switch to Clear Ledger theme"}
      >
        <span key={theme} className="theme-toggle-icon" aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
        <span className="theme-toggle-label">{theme === "light" ? "Midnight Graphite" : "Clear Ledger"}</span>
      </button>
      <AuthControls />
    </nav>
  );
}

