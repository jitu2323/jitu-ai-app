"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import OAuthButtons from "../oauth-buttons";

export default function Signup() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    setMsg("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const d = await r.json();
      if (!r.ok) {
        setError(d.error || "Signup failed.");
        return;
      }
      if (d.confirmationRequired) {
        setMsg(d.message);
        return;
      }
      router.replace("/");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page mx-auto flex min-h-[85vh] max-w-md flex-col justify-center p-5">
      <div className="auth-card rounded-2xl border border-slate-700 bg-slate-900/70 p-7">
        <p className="text-xs font-bold tracking-[.2em] text-blue-300">HUMAN × INTELLIGENCE</p>
        <h1 className="mt-3 text-3xl font-bold">Create your account</h1>
        <p className="mt-2 text-sm text-slate-400">Your own private JITU AI workspace.</p>

        <OAuthButtons />
        <label className="mt-6 block text-sm" htmlFor="signup-email">Email</label>
        <input id="signup-email" className="mt-2 w-full p-3" type="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />

        <label className="mt-4 block text-sm" htmlFor="signup-password">Password</label>
        <div className="relative mt-2">
          <input id="signup-password" className="w-full p-3 pr-20" type={showPassword ? "text" : "password"}
            autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters" />
          <button type="button" onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
            className="absolute inset-y-0 right-3 my-auto rounded-md px-2 text-sm font-medium text-blue-300 hover:text-blue-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-400">Password is screened against known breach data using a privacy-preserving hash check.</p>

        <label className="mt-4 block text-sm" htmlFor="signup-confirm">Confirm password</label>
        <div className="relative mt-2">
          <input id="signup-confirm" className="w-full p-3 pr-20" type={showConfirm ? "text" : "password"}
            autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter password" />
          <button type="button" onClick={() => setShowConfirm((shown) => !shown)}
            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirm}
            className="absolute inset-y-0 right-3 my-auto rounded-md px-2 text-sm font-medium text-blue-300 hover:text-blue-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
            {showConfirm ? "Hide" : "Show"}
          </button>
        </div>

        <button className="mt-6 w-full rounded-xl bg-blue-600 p-3 font-bold" disabled={busy} onClick={submit}>
          {busy ? "Creating account…" : "Create account"}
        </button>
        {error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
        {msg && <p className="mt-3 text-sm text-emerald-300" role="status">{msg}</p>}
        <p className="mt-5 text-sm text-slate-400">Already have an account? <Link className="text-blue-300" href="/login">Log in</Link></p>
      </div>
    </main>
  );
}
