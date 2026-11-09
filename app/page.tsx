import Link from "next/link";
import DashboardLiveData from "./dashboard-live-data";

const NAV_GROUPS = [
  {
    label: "WORKSPACE",
    items: [
      { href: "/", icon: "⌂", label: "Overview", active: true },
      { href: "/chat", icon: "✳", label: "AI Assistant" },
      { href: "/post", icon: "▤", label: "Post Studio" },
      { href: "/reply", icon: "↗", label: "Reply Assistant" },
      { href: "/write", icon: "T", label: "Writing Lab" },
      { href: "/camera", icon: "◎", label: "AI Vision" },
    ],
  },
  {
    label: "BUSINESS",
    items: [
      { href: "/ledger", icon: "৳", label: "Finance & Ledger" },
      { href: "/retail", icon: "▣", label: "Retail Business OS" },
      { href: "/orders", icon: "□", label: "Orders" },
      { href: "/shop", icon: "▣", label: "Business profile" },
    ],
  },
  {
    label: "CONNECTIONS",
    items: [
      { href: "/integrations", icon: "⌘", label: "Integrations" },
      { href: "/moderator", icon: "✉", label: "Page Moderator" },
    ],
  },
];

const SHORTCUTS = [
  { href: "/chat", icon: "✳", title: "Ask JITU AI", description: "Get help with everyday business tasks", tone: "blue" },
  { href: "/post", icon: "▤", title: "Create a post", description: "Prepare content for your social pages", tone: "violet" },
  { href: "/reply", icon: "↗", title: "Reply to a customer", description: "Draft a clear customer response", tone: "teal" },
  { href: "/ledger", icon: "৳", title: "Record a transaction", description: "Add a payment, due or expense", tone: "amber" },
];

export default function Home() {
  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar" aria-label="Dashboard sidebar">
        <Link href="/" className="dashboard-brand">
          <span className="dashboard-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="30" height="30" fill="none">
              <path d="M8 26.5C8 17.4 14.6 10 23 10c5.2 0 8.7 2.6 11.4 6.2 2.2 2.9 4.1 6.1 6.6 8.2-2.7 7.6-8.7 13.6-16.7 13.6C15 38 8 33.3 8 26.5Z" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"/>
              <path d="M8.5 25.5c4.2-1.1 7.3-4.1 9.8-7.4 2.7-3.6 5.3-6.7 9.7-6.7 5.5 0 10.8 5.4 10.8 11.5 0 7.2-5.8 13.1-13 13.1-5.4 0-9.5-3.6-12.4-7.2" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" opacity=".68"/>
            </svg>
          </span>
          <span><strong>JITU AI</strong><small>BUSINESS WORKSPACE</small></span>
        </Link>
        <div className="sidebar-business">
          <span className="business-avatar">B</span>
          <span><strong>My Business</strong><small>Workspace overview</small></span>
          <span className="sidebar-chevron">⌄</span>
        </div>
        <div className="sidebar-navigation">
          {NAV_GROUPS.map((group) => (
            <div className="sidebar-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => (
                <Link key={item.href} href={item.href} className={item.active ? "sidebar-link active" : "sidebar-link"}>
                  <span className="sidebar-link-icon">{item.icon}</span><span>{item.label}</span>
                  {item.active && <span className="sidebar-active-dot" />}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-ai-status"><span className="sidebar-status-orb">✳</span><span><strong>JITU AI</strong><small>Your business co-pilot</small></span><span className="sidebar-online-dot" /></div>
          <p>HUMAN × INTELLIGENCE</p>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb"><span>Workspace</span><span>/</span><strong>Overview</strong></div>
          <div className="dashboard-topbar-actions">
            <span className="dashboard-date-label">YOUR BUSINESS, AT A GLANCE</span>
            <Link href="/shop" className="dashboard-profile" aria-label="Open business profile"><span className="profile-avatar">J</span><span><strong>Business profile</strong><small>Manage workspace</small></span><span className="profile-arrow">↗</span></Link>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome">
            <div className="welcome-copy">
              <span className="dashboard-eyebrow"><span className="welcome-live-dot" /> YOUR BUSINESS OVERVIEW</span>
              <h1>Good work starts<br /><span>with a clear view.</span></h1>
              <p>One workspace to organise your business, work smarter with AI and stay close to what matters.</p>
              <div className="welcome-actions">
                <Link href="/chat" className="dashboard-primary-button"><span>✳</span> Start with JITU AI <span className="button-arrow">↗</span></Link>
                <Link href="/shop" className="dashboard-secondary-button">Set up your business</Link>
              </div>
            </div>
            <div className="welcome-visual" aria-label="JITU AI Modern Flow identity">
              <style>{`
                .flow-mark { width: min(78%, 220px); height: auto; overflow: visible; }
                .flow-mark path { stroke-dasharray: 1; stroke-dashoffset: 0; animation: flow-breathe 5.8s ease-in-out infinite; transform-origin: center; }
                .flow-mark path:nth-child(2) { animation-delay: -.9s; }
                .flow-mark path:nth-child(3) { animation-delay: -1.8s; }
                @keyframes flow-breathe { 0%,100% { opacity:.72; transform:translateY(0) scale(.985); } 50% { opacity:1; transform:translateY(-4px) scale(1.015); } }
                @media (prefers-reduced-motion: reduce) { .flow-mark path { animation:none !important; } }
              `}</style>
              <svg className="flow-mark" viewBox="0 0 240 220" role="img" aria-label="Abstract flowing loop symbol" fill="none">
                <path d="M35 117c0-43 31-78 72-78 26 0 44 13 58 34 11 17 21 35 40 47-13 39-43 65-82 65-47 0-88-29-88-68Z" stroke="#65717D" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M35 115c21-5 38-20 52-39 17-22 34-42 61-42 34 0 61 29 61 64 0 40-30 71-69 71-29 0-49-17-66-38" stroke="#AAB3BC" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M58 157c17 18 39 28 63 28 39 0 72-27 84-64" stroke="#87939F" strokeWidth="9" strokeLinecap="round" opacity=".78"/>
              </svg>
              <div className="visual-caption"><span className="visual-caption-dot" /> READY WHEN YOU ARE</div>
            </div>
            <div className="welcome-index"><span>JITU AI</span><span>01 / WORKSPACE</span></div>
          </section>

          <section className="dashboard-section">
            <div className="dashboard-section-heading">
              <div><span className="dashboard-eyebrow">BUSINESS SNAPSHOT</span><h2>Performance overview</h2><p>Your key business numbers in one place.</p></div>
              <Link href="/ledger" className="dashboard-text-link">Open finance <span>↗</span></Link>
            </div>
            <DashboardLiveData />
          </section>

          <section className="dashboard-lower-grid">
            <div className="dashboard-panel quick-panel">
              <div className="dashboard-section-heading compact-heading"><div><span className="dashboard-eyebrow">QUICK ACTIONS</span><h2>Move work forward</h2></div><span className="panel-count">04 SHORTCUTS</span></div>
              <div className="dashboard-shortcut-grid">
                {SHORTCUTS.map((item) => (
                  <Link href={item.href} className="dashboard-shortcut" key={item.href}>
                    <span className={`shortcut-icon shortcut-${item.tone}`}>{item.icon}</span>
                    <span className="shortcut-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
                    <span className="shortcut-arrow">↗</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <footer className="dashboard-footer"><span>© 2026 JITU AI · HUMAN × INTELLIGENCE</span><span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/data-deletion">Data deletion</Link></span></footer>
        </div>
      </div>
    </main>
  );
}
