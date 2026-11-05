"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Page = { id: string; name: string; tasks?: string[]; connected?: boolean };
export default function Integrations() {
  const [pages, setPages] = useState<Page[]>([]);
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState<{ connected: boolean; page?: Page; configured: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function refresh() {
    const s = await fetch("/api/facebook/status", { cache: "no-store" }).then(r => r.json()).catch(() => null);
    setStatus(s);
    const p = await fetch("/api/facebook/pages", { cache: "no-store" }).then(r => r.json()).catch(() => null);
    if (p?.pages) setPages(p.pages);
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh(); const q = new URLSearchParams(location.search); if (q.get("connected") === "1") setMessage("Facebook login successful. Choose the Page you want JITU AI to moderate."); if (q.get("error")) setMessage("Facebook connection could not be completed: " + q.get("error")); }, []);

  async function connect() {
    setBusy(true); setMessage("");
    try { const r = await fetch("/api/facebook/connect"); const d = await r.json(); if (!r.ok) throw new Error(d.error); window.location.assign(d.url); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not start Facebook login."); setBusy(false); }
  }
  async function choosePage() {
    if (!selected) return;
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/facebook/select", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: selected }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      setMessage("Page connected. JITU AI can now receive the events allowed by your Meta permissions."); await refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not connect Page."); }
    finally { setBusy(false); }
  }
  async function disconnect() {
    if (!confirm("Disconnect this Facebook Page from JITU AI?")) return;
    setBusy(true);
    const r = await fetch("/api/facebook/disconnect", { method: "POST" });
    const d = await r.json(); setMessage(r.ok ? "Facebook Page disconnected." : d.error || "Disconnect failed.");
    await refresh(); setBusy(false);
  }

  return <main className="integration-page mx-auto min-h-screen max-w-5xl p-4 sm:p-8">
    <div className="mb-6"><Link href="/" className="text-sm text-cyan-300">← JITU AI workspace</Link><p className="mt-6 text-xs font-bold tracking-[.25em] text-cyan-300">PLUGIN MARKETPLACE · CHANNELS</p><h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">Connect your business</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">Each business owner connects their own Facebook Page using Meta&apos;s secure permission screen. Your Page credentials are not shared with other JITU AI users.</p></div>
    <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-500/15 text-2xl">f</div><div><h2 className="text-xl font-bold text-white">Facebook Page Moderator</h2><p className="text-xs text-slate-400">Messenger · Comments · Page events</p></div></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">{status?.connected ? "Connected" : "Not connected"}</span></div>
      {status?.connected && status.page ? <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="text-xs text-emerald-300">CONNECTED PAGE</p><p className="mt-1 text-lg font-bold text-white">{status.page.name}</p><p className="text-xs text-slate-400">Page ID: {status.page.id}</p><button disabled={busy} onClick={disconnect} className="mt-4 rounded-xl border border-rose-400/30 px-4 py-2 text-sm text-rose-200 disabled:opacity-50">Disconnect Page</button></div> :
      <div className="mt-6"><p className="text-sm leading-7 text-slate-300">1. Sign in to Facebook. 2. Choose the Page you manage. 3. Review and approve the permissions. You can disconnect any time.</p><button onClick={connect} disabled={busy || status?.configured === false} className="mt-4 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? "Opening Facebook…" : "Continue with Facebook"}</button>{status?.configured === false && <p className="mt-3 text-xs text-amber-300">Facebook integration is not configured by the JITU AI administrator yet. Meta App credentials and App Review are required before customers can connect.</p>}</div>}
      {pages.length > 0 && !status?.connected && <div className="mt-6 border-t border-white/10 pt-5"><label className="text-sm font-semibold text-white" htmlFor="page-choice">Choose your Facebook Page</label><select id="page-choice" value={selected} onChange={e => setSelected(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-white"><option value="">Select a Page…</option>{pages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><button disabled={!selected || busy} onClick={choosePage} className="mt-3 rounded-xl bg-violet-600 px-5 py-3 font-bold text-white disabled:opacity-40">Connect selected Page</button></div>}
      {message && <p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">{message}</p>}
    </section>
    <div className="mt-5 flex flex-wrap gap-3"><Link href="/moderator" className="rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-3 text-sm font-semibold text-cyan-200">Open Moderator Inbox →</Link></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h3 className="font-bold text-white">AI moderation controls</h3><p className="mt-2 text-sm leading-6 text-slate-400">Generate editable AI reply drafts, then approve individual Messenger replies, comment replies, hides, or deletes. Nothing is sent or moderated automatically.</p><span className="mt-3 inline-block text-xs text-amber-300">Approval-first mode</span></div><div className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h3 className="font-bold text-white">Other plugins</h3><p className="mt-2 text-sm leading-6 text-slate-400">The plugin directory will grow to include WhatsApp, Instagram, shop tools and other services. Each connection will be scoped to its owner.</p><span className="mt-3 inline-block text-xs text-cyan-300">Plugin framework foundation</span></div></div>
  </main>;
}
