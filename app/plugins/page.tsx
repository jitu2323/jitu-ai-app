"use client";

import Link from "next/link";

const plugins = [
  {
    name: "Facebook Page Moderator",
    category: "SOCIAL & CUSTOMER CARE",
    description: "Connect a Facebook Page, review incoming events and prepare AI reply drafts. Every reply or moderation action stays under your approval.",
    status: "Available",
    tone: "blue",
    href: "/integrations",
    action: "Configure integration",
    details: ["Page connection", "Event inbox", "Approval-first replies"],
  },
  {
    name: "WhatsApp Business",
    category: "MESSAGING",
    description: "A planned connection for organising customer conversations and preparing helpful replies from one workspace.",
    status: "Coming soon",
    tone: "green",
    details: ["Business account connection", "Conversation workflow", "Human-reviewed replies"],
  },
  {
    name: "Instagram",
    category: "SOCIAL & CUSTOMER CARE",
    description: "A planned channel for bringing supported Instagram business interactions into JITU AI.",
    status: "Coming soon",
    tone: "pink",
    details: ["Professional account connection", "Supported message events", "Draft-first workflow"],
  },
  {
    name: "Shop & commerce tools",
    category: "BUSINESS OPERATIONS",
    description: "Future connections for syncing useful product, order and customer information with your daily workflow.",
    status: "Planned",
    tone: "amber",
    details: ["Product information", "Order updates", "Business data controls"],
  },
];

export default function PluginCenter() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-blue-300 hover:text-blue-200">← JITU AI workspace</Link>
          <p className="mt-7 text-xs font-bold tracking-[.2em] text-blue-300">JITU AI · EXTENSIONS</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Plugin Center</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">Connect the tools your business uses. Each integration should explain what it can access, keep credentials protected and ask for your approval before taking action.</p>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold tracking-wide text-slate-300">INTEGRATION DIRECTORY</span>
      </header>

      <section className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4"><p className="text-xs text-slate-500">AVAILABLE NOW</p><p className="mt-1 text-2xl font-bold text-white">01</p><p className="mt-1 text-xs text-slate-400">Integration with a setup route</p></div>
        <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4"><p className="text-xs text-slate-500">IN DEVELOPMENT</p><p className="mt-1 text-2xl font-bold text-white">02</p><p className="mt-1 text-xs text-slate-400">Future channel integrations</p></div>
        <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4"><p className="text-xs text-slate-500">DEFAULT SAFETY</p><p className="mt-1 text-lg font-bold text-emerald-300">Approval first</p><p className="mt-1 text-xs text-slate-400">No automatic sending or moderation</p></div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {plugins.map((plugin) => (
          <article key={plugin.name} className="flex min-h-[290px] flex-col rounded-2xl border border-slate-700/90 bg-slate-900/75 p-5 transition-colors hover:border-slate-500">
            <div className="flex items-start justify-between gap-3">
              <div className={`grid h-11 w-11 place-items-center rounded-xl text-lg font-black tone-${plugin.tone}`}>
                {plugin.name === "Facebook Page Moderator" ? "f" : plugin.name === "WhatsApp Business" ? "W" : plugin.name === "Instagram" ? "◎" : "▦"}
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${plugin.status === "Available" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" : "border-slate-600 bg-slate-800 text-slate-300"}`}>{plugin.status}</span>
            </div>
            <p className="mt-5 text-[10px] font-bold tracking-[.16em] text-blue-300">{plugin.category}</p>
            <h2 className="mt-1 text-xl font-bold text-white">{plugin.name}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{plugin.description}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {plugin.details.map((detail) => <li key={detail} className="rounded-md border border-slate-700 bg-slate-950/70 px-2 py-1 text-[11px] text-slate-300">{detail}</li>)}
            </ul>
            <div className="mt-auto pt-5">
              {plugin.href ? <Link href={plugin.href} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">{plugin.action} <span>↗</span></Link> : <span className="text-xs text-slate-500">Not connectable yet — this listing is a roadmap item.</span>}
            </div>
          </article>
        ))}
      </section>

      <aside className="mt-6 rounded-xl border border-blue-400/20 bg-blue-400/5 p-4">
        <h2 className="text-sm font-semibold text-blue-100">Your data, your control</h2>
        <p className="mt-1 text-xs leading-6 text-slate-400">Only the Facebook Page Moderator currently has a configuration flow in this project branch. The other listings are roadmap previews, not working connections. Never enter service passwords or API keys into a plugin unless its secure connection flow is provided.</p>
      </aside>
    </main>
  );
}
