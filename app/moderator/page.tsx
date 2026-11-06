"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type EventPayload = { field?: string; value?: { comment_id?: string; item?: string; message?: string; id?: string; from?: { name?: string } }; sender?: { name?: string; id?: string }; message?: { text?: string }; postback?: { title?: string } };
type EventRow = { id: number; page_id: string; object: string; event: EventPayload; received_at: string };
type DraftState = { text: string; busy: boolean; error?: string; done?: string };

function eventDetails(row: EventRow) {
  const value = row.event?.value || {};
  if (row.object === "messaging" || row.event?.sender || row.event?.message) {
    return {
      kind: "message" as const,
      text: String(row.event?.message?.text || row.event?.postback?.title || ""),
      author: String(row.event?.sender?.name || row.event?.sender?.id || "Facebook user"),
      targetId: String(row.event?.sender?.id || ""),
      label: "Messenger",
    };
  }
  if (row.event?.field === "feed" || value.comment_id || value.item === "comment" || value.message) {
    return {
      kind: "comment" as const,
      text: String(value.message || ""),
      author: String(value.from?.name || "Facebook user"),
      targetId: String(value.comment_id || value.id || ""),
      label: "Page comment",
    };
  }
  return { kind: "other" as const, text: "", author: "Facebook event", targetId: "", label: row.object };
}

export default function ModeratorInbox() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<number, DraftState>>({});
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/facebook/events", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not load inbox");
      setEvents(d.events || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load inbox"); }
    finally { setLoading(false); }
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  function updateDraft(id: number, patch: Partial<DraftState>) {
    setDrafts(current => {
      const next: DraftState = { text: "", busy: false };
      Object.assign(next, current[id], patch);
      return { ...current, [id]: next };
    });
  }

  async function makeDraft(row: EventRow) {
    const detail = eventDetails(row);
    if (!detail.text) { updateDraft(row.id, { error: "This event has no text to draft a reply to." }); return; }
    updateDraft(row.id, { busy: true, error: "", done: "" });
    try {
      const r = await fetch("/api/facebook/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: row.page_id, text: detail.text, channel: detail.kind }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not create draft");
      updateDraft(row.id, { text: d.draft, busy: false });
    } catch (e) { updateDraft(row.id, { busy: false, error: e instanceof Error ? e.message : "Draft failed" }); }
  }

  async function act(row: EventRow, action: "send_message" | "reply_comment" | "hide_comment" | "delete_comment") {
    const detail = eventDetails(row);
    const draft = drafts[row.id]?.text?.trim() || "";
    if (action === "delete_comment" && !confirm("Permanently delete this Facebook comment? This cannot be undone.")) return;
    if (action === "hide_comment" && !confirm("Hide this Facebook comment from the Page?")) return;
    if ((action === "send_message" || action === "reply_comment") && !draft) { updateDraft(row.id, { error: "Create or write a reply first." }); return; }
    updateDraft(row.id, { busy: true, error: "", done: "" });
    try {
      const r = await fetch("/api/facebook/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: row.page_id, targetId: detail.targetId, message: draft, action }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Facebook action failed");
      updateDraft(row.id, { busy: false, done: action === "hide_comment" ? "Comment hidden." : action === "delete_comment" ? "Comment deleted." : "Reply sent." });
      setNotice("Facebook action completed.");
    } catch (e) { updateDraft(row.id, { busy: false, error: e instanceof Error ? e.message : "Facebook action failed" }); }
  }

  return <main className="moderator-page mx-auto min-h-screen max-w-5xl p-4 sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href="/integrations" className="text-sm text-cyan-300">← Plugins</Link>
      <button onClick={load} disabled={loading} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white disabled:opacity-50">{loading ? "Refreshing…" : "Refresh inbox"}</button>
    </div>
    <p className="mt-6 text-xs font-bold tracking-[.25em] text-cyan-300">FACEBOOK CHANNEL</p>
    <h1 className="mt-2 text-3xl font-black text-white">Page Moderator</h1>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Review incoming Page activity, generate AI reply drafts, and take actions only when you approve them. Automatic replies and automatic moderation remain OFF.</p>
    {notice && <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>}
    {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-sm text-rose-200">{error}</p>}
    <div className="mt-6 grid gap-4">
      {events.map(row => {
        const detail = eventDetails(row);
        const draft = drafts[row.id] || { text: "", busy: false };
        return <article key={row.id} className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><span className="text-xs font-bold text-cyan-300">{detail.label}</span><p className="mt-1 text-sm font-semibold text-white">{detail.author}</p></div>
            <time className="text-xs text-slate-500">{new Date(row.received_at).toLocaleString()}</time>
          </div>
          {detail.text ? <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-200">{detail.text}</p> : <p className="mt-4 text-xs text-slate-500">This event has no displayable text. Raw event details are available below.</p>}
          {(detail.kind === "message" || detail.kind === "comment") && detail.targetId && <div className="mt-4 border-t border-white/10 pt-4">
            <button disabled={draft.busy} onClick={() => makeDraft(row)} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{draft.busy ? "Working…" : "Generate AI reply draft"}</button>
            <textarea value={draft.text} onChange={e => updateDraft(row.id, { text: e.target.value })} placeholder="Write or edit your reply here…" rows={3} className="mt-3 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-sm text-white outline-none focus:border-cyan-300" />
            <div className="mt-3 flex flex-wrap gap-2">
              {detail.kind === "message" ? <button disabled={draft.busy || !draft.text.trim()} onClick={() => act(row, "send_message")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Approve & send message</button> : <>
                <button disabled={draft.busy || !draft.text.trim()} onClick={() => act(row, "reply_comment")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Approve & reply</button>
                <button disabled={draft.busy} onClick={() => act(row, "hide_comment")} className="rounded-xl border border-amber-400/30 px-4 py-2 text-sm text-amber-200 disabled:opacity-40">Hide comment</button>
                <button disabled={draft.busy} onClick={() => act(row, "delete_comment")} className="rounded-xl border border-rose-400/30 px-4 py-2 text-sm text-rose-200 disabled:opacity-40">Delete comment</button>
              </>}
            </div>
          </div>}
          {draft.error && <p className="mt-3 text-sm text-rose-300">{draft.error}</p>}
          {draft.done && <p className="mt-3 text-sm text-emerald-300">{draft.done}</p>}
          <details className="mt-4"><summary className="cursor-pointer text-xs text-slate-500">Raw event details</summary><pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words text-xs leading-5 text-slate-400">{JSON.stringify(row.event, null, 2)}</pre></details>
        </article>;
      })}
      {!loading && !events.length && !error && <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center"><p className="font-semibold text-white">No Facebook activity yet</p><p className="mt-2 text-sm text-slate-400">Connect a Page and complete Meta webhook configuration to receive messages and comments here.</p><Link href="/integrations" className="mt-4 inline-block text-sm text-cyan-300">Connect a Page →</Link></div>}
    </div>
    <p className="mt-8 text-xs leading-5 text-slate-500">Safety: AI replies are drafts. Sending, hiding, and deleting require a separate click and may require Meta permission or App Review approval.</p>
  </main>;
}
