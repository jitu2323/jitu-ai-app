"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import OAuthButtons from "../oauth-buttons";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email || !password || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const d = await r.json();
      if (r.ok) {
        router.replace("/");
        return;
      }
      setError(d.error || "Login failed.");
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
        <h1 className="mt-3 text-3xl font-bold">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-400">Log in to your JITU AI account.</p>

        <OAuthButtons />
        <label className="mt-6 block text-sm" htmlFor="login-email">Email</label>
        <input id="login-email" className="mt-2 w-full p-3" type="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />

        <label className="mt-4 block text-sm" htmlFor="login-password">Password</label>
        <div className="relative mt-2">
          <input id="login-password" className="w-full p-3 pr-20" type={showPassword ? "text" : "password"}
            autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password" onKeyDown={(e) => e.key === "Enter" && submit()} />
          <button type="button" onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
            className="absolute inset-y-0 right-3 my-auto rounded-md px-2 text-sm font-medium text-blue-300 hover:text-blue-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <button className="mt-6 w-full rounded-xl bg-blue-600 p-3 font-bold" disabled={busy} onClick={submit}>
          {busy ? "Logging in…" : "Log in"}
        </button>
        {error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
        <p className="mt-4 text-sm"><Link className="text-blue-300" href="/forgot-password">Forgot password?</Link></p>
        <p className="mt-5 text-sm text-slate-400">New to JITU AI? <Link className="text-blue-300" href="/signup">Create account</Link></p>
      </div>
    </main>
  );
}
