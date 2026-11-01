import Link from "next/link";

const TOOLS = [
  { href: "/chat", icon: "✦", tag: "CORE AI", title: "AI Companion", text: "Think, ask, plan and get intelligent help.", tone: "violet" },
  { href: "/post", icon: "◈", tag: "CREATE", title: "Post Studio", text: "Create scroll-stopping business posts.", tone: "pink" },
  { href: "/reply", icon: "↗", tag: "CONNECT", title: "Reply Assistant", text: "Turn customer messages into great replies.", tone: "cyan" },
  { href: "/write", icon: "⌘", tag: "LANGUAGE", title: "Writing Lab", text: "Rewrite, translate and polish any text.", tone: "blue" },
  { href: "/camera", icon: "◎", tag: "VISION", title: "AI Vision", text: "Understand products and photos with AI.", tone: "purple" },
  { href: "/ledger", icon: "▤", tag: "FINANCE", title: "Smart Ledger", text: "Track baki, payments and expenses.", tone: "green" },
  { href: "/orders", icon: "▣", tag: "OPERATIONS", title: "Order Control", text: "Keep every customer order organized.", tone: "orange" },
  { href: "/shop", icon: "◇", tag: "WORKSPACE", title: "My Business", text: "Your shop details, ready for every task.", tone: "gold" },
];

const STATS = [
  { value: "01", label: "YOUR AI WORKSPACE" },
  { value: "08", label: "SMART TOOLS" },
  { value: "24/7", label: "READY WHEN YOU ARE" },
];

export default function Home() {
  return (
    <main className="ai-home mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <section className="hero-panel relative overflow-hidden rounded-[2rem] px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-glow hero-glow-one" aria-hidden="true" />
        <div className="hero-glow hero-glow-two" aria-hidden="true" />
        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-4 py-2 text-xs font-semibold tracking-[.2em] text-cyan-200">
              <span className="live-dot" /> INTELLIGENCE SYSTEM · ONLINE
            </div>
            <p className="mb-3 text-xs font-bold tracking-[.35em] text-violet-300">YOUR BUSINESS, REIMAGINED</p>
            <h1 className="hero-title text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Meet your<br /><span>JITU AI.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              One intelligent space to think, create, communicate and run your business. Your everyday work, upgraded with AI.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/chat" className="primary-cta">
                <span>✦</span> Enter AI workspace <span aria-hidden="true">↗</span>
              </Link>
              <Link href="/shop" className="secondary-cta">Set up my business</Link>
            </div>
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {STATS.map((s) => <div key={s.label}><div className="text-2xl font-black text-white sm:text-3xl">{s.value}</div><div className="mt-1 text-[9px] font-bold tracking-[.16em] text-slate-400 sm:text-[10px]">{s.label}</div></div>)}
            </div>
          </div>
          <div className="core-stage" aria-label="JITU AI holographic core">
            <div className="core-orbit orbit-a" /><div className="core-orbit orbit-b" /><div className="core-orbit orbit-c" />
            <div className="core-particle particle-a" /><div className="core-particle particle-b" /><div className="core-particle particle-c" />
            <div className="core-shell"><div className="core-inner"><div className="core-symbol">J</div><div className="core-word">JITU<span>INTELLIGENCE</span></div></div></div>
            <div className="core-caption"><span className="live-dot" /> NEURAL CORE ACTIVE</div>
          </div>
        </div>
        <div className="hero-bottom-line" aria-hidden="true" />
      </section>

      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div><p className="section-kicker">THE TOOL UNIVERSE</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">Your AI control room<span className="text-cyan-300">.</span></h2><p className="mt-2 text-sm text-slate-400">Everything you need, in one intelligent workspace.</p></div>
          <div className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-slate-300">8 MODULES <span className="ml-2 text-cyan-300">● READY</span></div>
        </div>
        <div className="tool-grid">
          {TOOLS.map((tool, index) => (
            <Link key={tool.href} href={tool.href} className={`tool-card tone-${tool.tone}`}>
              <div className="tool-card-top"><span className="tool-icon">{tool.icon}</span><span className="tool-index">0{index + 1}</span></div>
              <div className="mt-7"><p className="tool-tag">{tool.tag}</p><h3 className="mt-2 text-xl font-bold text-white">{tool.title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{tool.text}</p></div>
              <div className="tool-open"><span>Open module</span><span className="text-lg">↗</span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-[1.4fr_.6fr]">
        <div className="bottom-panel">
          <div className="flex items-center gap-3"><div className="mini-core">✦</div><div><p className="section-kicker">BUILT FOR REAL WORK</p><h3 className="mt-1 text-lg font-bold text-white">Human decisions. AI-powered momentum.</h3></div></div>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">JITU AI helps you move faster while keeping you in control. Review every AI draft before sharing it with customers.</p>
        </div>
        <div className="bottom-panel flex flex-col justify-center"><p className="section-kicker">WHAT'S NEXT</p><p className="mt-2 text-sm font-semibold text-white">More intelligence is evolving.</p><p className="mt-1 text-xs leading-6 text-slate-400">New capabilities will appear here as they become ready.</p></div>
      </section>
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500"><span>JITU AI · HUMAN × INTELLIGENCE</span><span className="flex flex-wrap gap-4"><Link href="/privacy" className="hover:text-cyan-300">Privacy</Link><Link href="/terms" className="hover:text-cyan-300">Terms</Link><Link href="/data-deletion" className="hover:text-cyan-300">Data deletion</Link><span>AI outputs are drafts. You stay in control.</span></span></footer>
    </main>
  );
}
