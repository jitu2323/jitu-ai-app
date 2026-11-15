"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type EventPayload = { field?: string; value?: { comment_id?: string; item?: string; message?: string; id?: string; from?: { name?: string } }; sender?: { name?: string; id?: string }; message?: { text?: string }; postback?: { title?: string } };
type EventRow = { id: number; page_id: string; object: string; event: EventPayload; received_at: string };
type DraftState = { text: string; busy: boolean; error?: string; done?: string };
type AutoReplyFaq = { id: string; enabled: boolean; triggers: string[]; answer: string };
type AiProvider = { id: "gemini" | "openai" | "anthropic"; label: string; model: string; configured: boolean; keyVariable: string };
type AutoReplySettings = { enabled: boolean; mode: "faq" | "ai"; provider: AiProvider["id"]; businessContext: string; faqs: AutoReplyFaq[] };
type FacebookPage = { id: string; name: string };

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
  const [autoReplyPage, setAutoReplyPage] = useState<FacebookPage | null>(null);
  const [autoReply, setAutoReply] = useState<AutoReplySettings>({ enabled: false, mode: "faq", provider: "gemini", businessContext: "", faqs: [] });
  const [aiProviders, setAiProviders] = useState<AiProvider[]>([]);
  const [autoReplyLoading, setAutoReplyLoading] = useState(true);
  const [autoReplySaving, setAutoReplySaving] = useState(false);
  const [autoReplyError, setAutoReplyError] = useState("");
  const [autoReplyNotice, setAutoReplyNotice] = useState("");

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

  async function loadAutoReplySettings() {
    setAutoReplyLoading(true);
    setAutoReplyError("");
    try {
      const statusResponse = await fetch("/api/facebook/status", { cache: "no-store" });
      const status = await statusResponse.json();
      if (!statusResponse.ok || !status.connected || !status.page?.id) throw new Error(status.error || "Connect a Facebook Page to configure auto-reply.");
      const page = status.page as FacebookPage;
      setAutoReplyPage(page);
      const response = await fetch("/api/facebook/auto-reply?pageId=" + encodeURIComponent(page.id), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load auto-reply settings.");
      setAiProviders(Array.isArray(data.providers) ? data.providers : []);
      setAutoReply({
        enabled: data.settings?.enabled === true,
        mode: data.settings?.mode === "ai" ? "ai" : "faq",
        provider: data.settings?.provider === "openai" || data.settings?.provider === "anthropic" ? data.settings.provider : "gemini",
        businessContext: typeof data.settings?.businessContext === "string" ? data.settings.businessContext : "",
        faqs: Array.isArray(data.settings?.faqs) ? data.settings.faqs : [],
      });
    } catch (e) {
      setAutoReplyPage(null);
      setAutoReplyError(e instanceof Error ? e.message : "Could not load auto-reply settings.");
    } finally { setAutoReplyLoading(false); }
  }

  async function saveAutoReplySettings() {
    if (!autoReplyPage || autoReplySaving) return;
    if (autoReply.enabled && autoReply.mode === "faq" && !autoReply.faqs.some(faq => faq.enabled && faq.triggers.some(Boolean) && faq.answer.trim())) {
      setAutoReplyError("Add at least one complete, enabled FAQ before turning FAQ auto-reply on.");
      return;
    }
    if (autoReply.enabled && autoReply.mode === "ai" && autoReply.businessContext.trim().length < 20) {
      setAutoReplyError("Add at least 20 characters of approved business facts before enabling AI replies.");
      return;
    }
    if (autoReply.enabled) {
      const providerLabel = aiProviders.find(provider => provider.id === autoReply.provider)?.label || "the selected AI provider";
      const confirmation = autoReply.mode === "ai"
        ? "Enable AI Messenger replies for " + autoReplyPage.name + "? Incoming customer text and the business facts/FAQs you provide will be sent to " + providerLabel + ". Replies will be in English. JITU AI sends only replies it judges to be routine and supported by those facts. Pricing, payments, stock, orders, delivery, returns, complaints, personal information, unclear questions, and attachments stay manual. AI may still make mistakes. You can switch it off at any time."
        : "Keep automatic Messenger replies enabled for " + autoReplyPage.name + "? JITU AI will send only the exact answers you save for matching FAQ triggers. Price, payment, stock, order, return, personal-information, ambiguous, and attachment messages stay manual. You can switch auto-reply off at any time.";
      if (!window.confirm(confirmation)) return;
    }

    setAutoReplySaving(true); setAutoReplyError(""); setAutoReplyNotice("");
    try {
      const response = await fetch("/api/facebook/auto-reply", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId: autoReplyPage.id, enabled: autoReply.enabled, mode: autoReply.mode, provider: autoReply.provider, businessContext: autoReply.businessContext, faqs: autoReply.faqs }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save auto-reply settings.");
      setAutoReply({ enabled: data.settings.enabled === true, mode: data.settings.mode === "ai" ? "ai" : "faq", provider: data.settings.provider === "openai" || data.settings.provider === "anthropic" ? data.settings.provider : "gemini", businessContext: data.settings.businessContext || "", faqs: data.settings.faqs || [] });
      if (Array.isArray(data.providers)) setAiProviders(data.providers);
      setAutoReplyNotice("Settings saved. " + (data.settings.mode === "ai" ? "AI" : "FAQ") + " auto-reply is " + (data.settings.enabled ? "on" : "off") + ".");
    } catch (e) { setAutoReplyError(e instanceof Error ? e.message : "Could not save auto-reply settings."); }
    finally { setAutoReplySaving(false); }
  }

  function addAutoReplyFaq() {
    setAutoReply(current => ({ ...current, faqs: [...current.faqs, { id: "faq-" + crypto.randomUUID(), enabled: true, triggers: [], answer: "" }] }));
  }

  function updateAutoReplyFaq(id: string, patch: Partial<AutoReplyFaq>) {
    setAutoReply(current => ({ ...current, faqs: current.faqs.map(faq => faq.id === id ? { ...faq, ...patch } : faq) }));
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); loadAutoReplySettings(); }, []);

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
    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Review incoming Page activity, generate AI reply drafts, and approve moderation actions. Automatic comment moderation remains off. FAQ and AI Messenger replies are optional and start off; AI replies are sent in English.</p>
    {notice && <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>}
    {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-sm text-rose-200">{error}</p>}
    <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold tracking-[.2em] text-cyan-300">OPTIONAL · OWNER CONTROLLED</p><h2 className="mt-2 text-xl font-bold text-white">Automatic Messenger replies</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">FAQ mode পাঠায় তোমার save করা হুবহু উত্তর। AI mode incoming text বুঝে, তোমার দেওয়া business facts থেকে English reply লিখে। Unknown বা sensitive প্রশ্ন মানুষ দেখবে। / FAQ mode sends your exact saved answer. AI mode understands routine text and replies in English using your business facts. Unknown or sensitive questions stay manual.</p></div>
        {autoReplyPage && <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-slate-300">{autoReply.enabled ? "ON" : "OFF"} · {autoReply.mode === "ai" ? "AI" : "FAQ"} · {autoReplyPage.name}</span>}
      </div>
      {autoReplyLoading ? <p className="mt-4 text-sm text-slate-400">Loading Page settings…</p> : autoReplyPage ? <>
        <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-semibold text-white">
          <input type="checkbox" checked={autoReply.enabled} onChange={event => setAutoReply(current => ({ ...current, enabled: event.target.checked }))} />
          Enable automatic replies / স্বয়ংক্রিয় উত্তর চালু করুন
        </label>
        <label className="mt-4 block text-xs font-medium text-slate-300">Reply mode / উত্তরের ধরন<select value={autoReply.mode} onChange={event => setAutoReply(current => ({ ...current, mode: event.target.value === "ai" ? "ai" : "faq" }))} className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-sm text-white outline-none focus:border-cyan-300"><option value="faq">Exact saved FAQ answer / FAQ-এর হুবহু উত্তর</option><option value="ai">AI understands routine messages / AI দিয়ে সাধারণ message-এর উত্তর</option></select></label>
        {autoReply.mode === "ai" && <div className="mt-4 space-y-4 rounded-xl border border-violet-300/20 bg-violet-300/5 p-3 sm:p-4">
          <label className="block text-xs font-semibold text-slate-200">AI model / AI মডেল<select value={autoReply.provider} onChange={event => setAutoReply(current => ({ ...current, provider: event.target.value === "openai" || event.target.value === "anthropic" ? event.target.value : "gemini" }))} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-sm text-white outline-none focus:border-violet-300">{aiProviders.map(provider => <option key={provider.id} value={provider.id} disabled={!provider.configured}>{provider.label} · {provider.model}{provider.configured ? " · Ready" : " · API key needed"}</option>)}</select>{aiProviders.find(provider => provider.id === autoReply.provider && !provider.configured) && <span className="mt-2 block font-normal text-amber-200">Add {aiProviders.find(provider => provider.id === autoReply.provider)?.keyVariable} to the server environment to use this model.</span>}</label>
          <label className="block text-xs font-semibold text-slate-200">Approved business facts for AI / AI-কে জানাতে business-এর তথ্য<textarea value={autoReply.businessContext} maxLength={3000} onChange={event => setAutoReply(current => ({ ...current, businessContext: event.target.value.slice(0, 3000) }))} placeholder="Business name, what you sell, confirmed opening hours, and basic service information. Do not add customer personal data." rows={5} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-sm text-white outline-none focus:border-violet-300" /></label>
          <p className="text-xs leading-5 text-slate-400">কমপক্ষে ২০ অক্ষরের owner-approved facts দিন। Incoming message ও এই facts/FAQ বাছাই করা provider-এ পাঠানো হবে। তথ্য থেকে নিশ্চিত উত্তর না পেলে, অথবা দাম/পেমেন্ট/স্টক/অর্ডার/ডেলিভারি/রিফান্ড/অভিযোগ/ব্যক্তিগত তথ্য হলে AI reply পাঠাবে না।</p>
        </div>}
        <div className="mt-4 space-y-3">
          {autoReply.faqs.map((faq, index) => <article key={faq.id} className="rounded-xl border border-white/10 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><label className="flex items-center gap-2 text-sm font-semibold text-white"><input type="checkbox" checked={faq.enabled} onChange={event => updateAutoReplyFaq(faq.id, { enabled: event.target.checked })} />FAQ {index + 1} active</label><button type="button" onClick={() => setAutoReply(current => ({ ...current, faqs: current.faqs.filter(item => item.id !== faq.id) }))} className="text-xs text-rose-300">Remove</button></div>
            <label className="mt-3 block text-xs font-medium text-slate-300">Trigger phrases / চেনার শব্দ <span className="text-slate-500">(comma separated)</span><input value={faq.triggers.join(", ")} onChange={event => updateAutoReplyFaq(faq.id, { triggers: [...new Set(event.target.value.split(",").map(value => value.trim().slice(0, 100)).filter(Boolean))].slice(0, 8) })} placeholder="opening hours, দোকান কখন খোলা" className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-sm text-white outline-none focus:border-cyan-300" /></label>
            <label className="mt-3 block text-xs font-medium text-slate-300">Exact answer / হুবহু উত্তর<textarea value={faq.answer} maxLength={500} onChange={event => updateAutoReplyFaq(faq.id, { answer: event.target.value.slice(0, 500) })} placeholder="Write the exact reply the Page is allowed to send…" rows={3} className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-sm text-white outline-none focus:border-cyan-300" /></label>
          </article>)}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={addAutoReplyFaq} disabled={autoReply.faqs.length >= 20} className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add FAQ / FAQ যোগ করুন</button>
          <button type="button" onClick={saveAutoReplySettings} disabled={autoReplySaving} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{autoReplySaving ? "Saving…" : "Save settings / সংরক্ষণ"}</button>
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">AI replies are generated only from your approved facts and FAQs. Complaints, financial, inventory, order, delivery, return, personal-information, uncertain, and attachment messages stay in the human-reviewed inbox. AI may make mistakes; review the inbox regularly. Meta may restrict live auto-replies until `pages_messaging` App Review is approved.</p>
        {autoReplyNotice && <p role="status" className="mt-3 text-sm text-emerald-300">{autoReplyNotice}</p>}
      </> : <p className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-200">{autoReplyError || "Connect a Facebook Page to configure automatic replies."}</p>}
      {autoReplyError && autoReplyPage && <p role="alert" className="mt-3 text-sm text-rose-300">{autoReplyError}</p>}
    </section>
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
