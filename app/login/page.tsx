"use client";

import Link from "next/link";
import { useState } from "react";
import type { PointerEvent } from "react";
import { useRouter } from "next/navigation";
import OAuthButtons from "../oauth-buttons";
import ModernFlowMark from "../../components/brand/ModernFlowMark";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function tiltLoginCore(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
    event.currentTarget.style.setProperty("--login-pointer-x", `${x.toFixed(2)}deg`);
    event.currentTarget.style.setProperty("--login-pointer-y", `${y.toFixed(2)}deg`);
  }

  function resetLoginCore(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--login-pointer-x", "0deg");
    event.currentTarget.style.setProperty("--login-pointer-y", "0deg");
  }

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
    <main className="auth-page auth-layout">
      <section className="auth-showcase" aria-label="JITU AI business workspace">
        <div className="auth-showcase-brand"><ModernFlowMark size={48} /><span><strong>JITU AI</strong><small>HUMAN × INTELLIGENCE</small></span></div>
        <div className="auth-showcase-copy">
          <span className="auth-kicker">BUSINESS, IN BETTER FOCUS</span>
          <h1>One intelligent workspace.<br /><em>More room to grow.</em></h1>
          <p>Bring customer conversations, daily operations and business decisions into one clear place—with AI that supports your work.</p>
        </div>
        <div
          className="login-intelligence-visual"
          aria-label="JITU AI business capabilities"
          onPointerMove={tiltLoginCore}
          onPointerLeave={resetLoginCore}
        >
          <div className="login-intelligence-grid" aria-hidden="true" />
          <div className="login-intelligence-orbit login-orbit-one" aria-hidden="true" />
          <div className="login-intelligence-orbit login-orbit-two" aria-hidden="true" />
          <div className="login-core-aura" aria-hidden="true" />
          <div className="login-core-tile"><ModernFlowMark size={76} /><span>JITU AI CORE</span></div>
          <div className="login-capability-card capability-customer">
            <span className="capability-icon">✳</span><span><strong>Customer intelligence</strong><small>Replies · Follow-ups · Support</small></span><i />
          </div>
          <div className="login-capability-card capability-sales">
            <span className="capability-icon">↗</span><span><strong>Sales & growth</strong><small>Insights · Offers · Decisions</small></span><i />
          </div>
          <div className="login-capability-card capability-operations">
            <span className="capability-icon">▤</span><span><strong>Daily operations</strong><small>Orders · Ledger · Planning</small></span><i />
          </div>
          <div className="login-intelligence-caption"><span className="login-caption-pulse" /> ONE AI. EVERYDAY BUSINESS WORK.</div>
        </div>
        <div className="auth-showcase-foot"><span>BUILT FOR THE WAY BUSINESS WORKS</span><span>01 — JITU AI</span></div>
      </section>
      <section className="auth-card auth-form-card">
        <div className="auth-form-heading">
          <span className="auth-mobile-mark"><ModernFlowMark size={34} /></span>
          <p className="auth-form-eyebrow">YOUR WORKSPACE IS READY</p>
          <h2>Welcome back.</h2>
          <p>Log in to continue to your business workspace.</p>
        </div>
        <OAuthButtons />
        <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>
        <label className="mt-5 block text-sm font-semibold" htmlFor="login-email">Email address</label>
        <input id="login-email" className="mt-2 w-full p-3" type="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <label className="mt-4 block text-sm font-semibold" htmlFor="login-password">Password</label>
        <div className="relative mt-2">
          <input id="login-password" className="w-full p-3 pr-20" type={showPassword ? "text" : "password"}
            autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password" onKeyDown={(e) => e.key === "Enter" && submit()} />
          <button type="button" onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
            className="absolute inset-y-0 right-3 my-auto rounded-md px-2 text-sm font-semibold">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <div className="auth-forgot-row"><Link href="/forgot-password">Forgot password?</Link></div>
        <button className="auth-submit mt-5 w-full rounded-xl p-3 font-bold" aria-busy={busy} disabled={busy} onClick={submit}>
          <span>{busy ? "Signing you in…" : "Continue to workspace"}</span><span aria-hidden="true">↗</span>
        </button>
        {error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
        <p className="auth-signup-line">New to JITU AI? <Link href="/signup">Create an account</Link></p>
        <p className="auth-security-note"><span aria-hidden="true">◈</span> Your business workspace is private to your account.</p>
      </section>
    </main>
  );}
