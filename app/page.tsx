import Link from "next/link";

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

const METRICS = [
  { label: "Today's revenue", value: "—", note: "Connect sales records to view", icon: "৳", tone: "blue" },
  { label: "Orders in progress", value: "—", note: "Your active orders will appear here", icon: "□", tone: "violet" },
  { label: "Customer dues", value: "—", note: "Track outstanding balances", icon: "↗", tone: "amber" },
  { label: "Business expenses", value: "—", note: "Review recorded expenses", icon: "⌁", tone: "green" },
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
          <span className="dashboard-brand-mark">J</span>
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
            <div className="welcome-visual" aria-label="JITU AI abstract intelligence core">
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />
              <div className="visual-orbit orbit-three" />
              <div className="visual-core"><span>J</span><small>INTELLIGENCE</small></div>
              <span className="visual-spark spark-one" />
              <span className="visual-spark spark-two" />
              <span className="visual-spark spark-three" />
              <div className="visual-caption"><span className="visual-caption-dot" /> READY WHEN YOU ARE</div>
            </div>
            <div className="welcome-index"><span>JITU AI</span><span>01 / WORKSPACE</span></div>
          </section>

          <section className="dashboard-section">
            <div className="dashboard-section-heading">
              <div><span className="dashboard-eyebrow">BUSINESS SNAPSHOT</span><h2>Performance overview</h2><p>Your key business numbers in one place.</p></div>
              <Link href="/ledger" className="dashboard-text-link">Open finance <span>↗</span></Link>
            </div>
            <div className="dashboard-metric-grid">
              {METRICS.map((metric) => (
                <article className="dashboard-metric-card" key={metric.label}>
                  <div className="metric-card-top"><span className={`metric-icon metric-${metric.tone}`}>{metric.icon}</span><span className="metric-period">OVERVIEW</span></div>
                  <p>{metric.label}</p><strong className="metric-value">{metric.value}</strong><small>{metric.note}</small>
                </article>
              ))}
            </div>
            <p className="dashboard-data-note"><span>i</span> Live totals are not connected to this overview yet. Add and connect your business records to populate these figures.</p>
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
            <div className="dashboard-panel activity-panel">
              <div className="dashboard-section-heading compact-heading"><div><span className="dashboard-eyebrow">ACTIVITY</span><h2>Recent updates</h2></div><span className="activity-live-label"><span /> LIVE FEED</span></div>
              <div className="activity-empty">
                <span className="activity-empty-icon">◷</span>
                <strong>Your activity will appear here</strong>
                <p>Sales, orders and business updates will be gathered in this space as connected records become available.</p>
                <Link href="/orders">View orders <span>↗</span></Link>
              </div>
            </div>
          </section>

          <footer className="dashboard-footer"><span>© 2026 JITU AI · HUMAN × INTELLIGENCE</span><span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/data-deletion">Data deletion</Link></span></footer>
        </div>
      </div>
    </main>
  );
}
