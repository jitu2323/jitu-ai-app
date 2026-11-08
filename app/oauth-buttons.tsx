"use client";

import { useState } from "react";

const providers = [
  { id: "google", label: "Google", enabled: true },
  { id: "facebook", label: "Facebook", enabled: false },
  { id: "github", label: "GitHub", enabled: false },
] as const;

export default function OAuthButtons() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  function start(provider: string) {
    if (busy || !providers.some((item) => item.id === provider && item.enabled)) return;
    setBusy(provider);
    setError("");
    window.location.assign("/api/auth/oauth?provider=" + encodeURIComponent(provider));
  }

  return (
    <div className="auth-oauth mt-5 space-y-2">
      <div className="relative py-2 text-center text-xs text-slate-400">
        <span className="bg-slate-900 px-3">OR CONTINUE WITH</span>
      </div>
      {providers.map((provider) => (
        <button
          key={provider.id}
          type="button"
          disabled={!!busy || !provider.enabled}
          aria-disabled={!provider.enabled}
          title={!provider.enabled ? provider.label + " sign-in setup is not complete yet" : undefined}
          onClick={() => start(provider.id)}
          className="w-full rounded-xl border border-slate-600 p-3 text-sm font-semibold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy === provider.id
            ? "Redirecting…"
            : provider.enabled
              ? "Continue with " + provider.label
              : provider.label + " · Setup required"}
        </button>
      ))}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <p className="text-center text-xs text-slate-500">
        Google sign-in is available. Facebook and GitHub sign-in will appear once their provider credentials are configured.
      </p>
    </div>
  );
}
