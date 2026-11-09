import Link from "next/link";
import DashboardLiveData from "./dashboard-live-data";
import ModernFlowMark from "../components/brand/ModernFlowMark";

const NAV_GROUPS = [
  {
    label: "WORKSPACE",
    items: [
      { href: "/", icon: "home", label: "Overview", active: true },
      { href: "/chat", icon: "sparkles", label: "AI Assistant" },
      { href: "/post", icon: "file", label: "Post Studio" },
      { href: "/reply", icon: "reply", label: "Reply Assistant" },
      { href: "/write", icon: "type", label: "Writing Lab" },
      { href: "/camera", icon: "scan", label: "AI Vision" },
    ],
  },
  {
    label: "BUSINESS",
    items: [
      { href: "/ledger", icon: "wallet", label: "Finance & Ledger" },
      { href: "/retail", icon: "store", label: "Retail Business OS" },
      { href: "/orders", icon: "package", label: "Orders" },
      { href: "/shop", icon: "building", label: "Business profile" },
    ],
  },
  {
    label: "CONNECTIONS",
    items: [
      { href: "/integrations", icon: "plug", label: "Integrations" },
      { href: "/moderator", icon: "message", label: "Page Moderator" },
    ],
  },
];

const SHORTCUTS = [
  { href: "/chat", icon: "sparkles", title: "Ask JITU AI", description: "Get help with everyday business tasks", tone: "blue" },
  { href: "/post", icon: "file", title: "Create a post", description: "Prepare content for your social pages", tone: "violet" },
  { href: "/reply", icon: "reply", title: "Reply to a customer", description: "Draft a clear customer response", tone: "teal" },
  { href: "/ledger", icon: "wallet", title: "Record a transaction", description: "Add a payment, due or expense", tone: "amber" },
];

const ICON_PATHS: Record<string, string[]> = {
  home: ["M3 10.5 12 3l9 7.5", "M5.5 9.5V21h13V9.5", "M9.5 21v-6.5h5V21"],
  sparkles: ["m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z", "m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z", "m5 15 .6 1.4L7 17l-1.4.6L5 19l-.6-1.4L3 17l1.4-.6L5 15Z"],
  file: ["M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z", "M14 3.5V8h4", "M8 12h8", "M8 16h8"],
  reply: ["M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2v-5.5A7.5 7.5 0 1 1 20 11.5Z", "m9 11 3-3 3 3", "M12 8v7"],
  type: ["M4 6V4h16v2", "M12 4v16", "M8 20h8"],
  scan: ["M4 8V5a1 1 0 0 1 1-1h3", "M16 4h3a1 1 0 0 1 1 1v3", "M20 16v3a1 1 0 0 1-1 1h-3", "M8 20H5a1 1 0 0 1-1-1v-3", "M8 12h8"],
  wallet: ["M4 6.5h15a1 1 0 0 1 1 1V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12", "M3 8h17", "M15 14h5", "M15.5 14h.01"],
  store: ["M4 10v10h16V10", "M3 10l2-6h14l2 6", "M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0", "M9 20v-6h6v6"],
  package: ["m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Z", "m3.5 7.5 8.5 4 8.5-4", "M12 21v-9.5", "m8 5 9 4.5"],
  building: ["M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", "M2 21h20", "M8 7h4", "M8 11h4", "M8 15h4", "M18 9h2v12"],
  plug: ["M9 7V3", "M15 7V3", "M7 7h10v4a5 5 0 0 1-10 0V7Z", "M12 16v5"],
  message: ["M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-4 2v-6.5a8.5 8.5 0 1 1 18-4Z", "M8 11h8", "M8 15h5"],
};
function DashboardIcon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(ICON_PATHS[name] ?? ICON_PATHS.sparkles).map((path, index) => <path key={index} d={path} />)}
    </svg>
  );
}

export default function Home() {
  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar" aria-label="Dashboard sidebar">
        <Link href="/" className="dashboard-brand">
          <ModernFlowMark size={42} className="dashboard-brand-mark" />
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
                  <span className="sidebar-link-icon"><DashboardIcon name={item.icon} /></span><span>{item.label}</span>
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
              <h1>Run your business<br /><span>with greater clarity.</span></h1>
              <p>A connected workspace for decisions, customer conversations and the daily work that moves your business forward.</p>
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
                    <span className={`shortcut-icon shortcut-${item.tone}`}><DashboardIcon name={item.icon} size={19} /></span>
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
