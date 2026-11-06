"use client";
import { useState } from "react";
export default function OAuthButtons() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  function start(provider: string) {
    if (busy) return;
    setBusy(provider); setError("");
    window.location.assign("/api/auth/oauth?provider=" + encodeURIComponent(provider));
  }
  return <div className="auth-oauth mt-5 space-y-2">
    <div className="relative py-2 text-center text-xs text-slate-400"><span className="bg-slate-900 px-3">OR CONTINUE WITH</span></div>
    {["google", "facebook", "github"].map(provider => <button key={provider} type="button" disabled={!!busy} onClick={() => start(provider)} className="w-full rounded-xl border border-slate-600 p-3 text-sm font-semibold hover:bg-slate-800 disabled:opacity-60">
      {busy === provider ? "Redirecting…" : "Continue with " + (provider === "google" ? "Google" : provider === "facebook" ? "Facebook" : "GitHub")}
    </button>)}
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
  </div>;
}