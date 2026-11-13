"use client";

import { useEffect, useState } from "react";

const providers = [
  { id: "google", label: "Google" },
  { id: "facebook", label: "Facebook" },
  { id: "github", label: "GitHub" },
] as const;

type ProviderId = (typeof providers)[number]["id"];
type ProviderReadiness = { state: "loading" | "ready" | "unavailable"; providers: Partial<Record<ProviderId, boolean>> };

export default function OAuthButtons() {
  const [busy, setBusy] = useState("");
  const [readiness, setReadiness] = useState<ProviderReadiness>({ state: "loading", providers: {} });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/providers", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Provider setup is unavailable.");
        const data = await response.json();
        const values = data.providers as Partial<Record<ProviderId, unknown>> | undefined;
        if (!values || typeof values !== "object") throw new Error("Provider setup is unavailable.");
        setReadiness({
          state: "ready",
          providers: {
            google: values.google === true,
            github: values.github === true,
            facebook: values.facebook === true,
          },
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setReadiness({ state: "unavailable", providers: {} });
      });
    return () => controller.abort();
  }, []);

  function start(provider: ProviderId) {
    if (busy || readiness.state !== "ready" || !readiness.providers[provider]) return;
    setBusy(provider);
    // OAuth must use a full-page navigation so the browser follows Supabase's redirect.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/api/auth/oauth?provider=" + encodeURIComponent(provider));
  }

  return (
    <div className="auth-oauth mt-5 space-y-2">
      <div className="relative py-2 text-center text-xs text-slate-400">
        <span className="bg-slate-900 px-3">OR CONTINUE WITH</span>
      </div>
      {providers.map((provider) => {
        const enabled = readiness.state === "ready" && readiness.providers[provider.id] === true;
        const buttonLabel = busy === provider.id
          ? "Redirecting…"
          : readiness.state === "loading"
            ? "Checking…"
            : readiness.state === "unavailable"
              ? provider.label + " · Temporarily unavailable"
              : enabled
                ? "Continue with " + provider.label
                : provider.label + " · Setup required";
        return <button
          key={provider.id}
          type="button"
          disabled={!!busy || readiness.state !== "ready" || !enabled}
          aria-disabled={readiness.state !== "ready" || !enabled}
          aria-busy={busy === provider.id}
          title={!enabled ? provider.label + " sign-in is not enabled in Supabase Auth" : undefined}
          onClick={() => start(provider.id)}
          className="auth-provider-button w-full rounded-xl border border-slate-600 p-3 text-sm font-semibold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >{buttonLabel}</button>;
      })}
      <p className="text-center text-xs text-slate-500">
        {readiness.state === "unavailable"
          ? "Email sign-in remains available. Social sign-in setup could not be checked."
          : "Google, Facebook and GitHub sign-in appear here when enabled in Supabase Auth. Email sign-in remains available."}
      </p>
    </div>
  );
}
