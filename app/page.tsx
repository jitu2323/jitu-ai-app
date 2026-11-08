import Link from "next/link";

const TOOLS = [
  { href: "/chat", icon: "✦", tag: "AI WORKSPACE", title: "AI Assistant", text: "Research ideas, solve problems and plan your next move.", tone: "blue" },
  { href: "/post", icon: "▤", tag: "CONTENT", title: "Post Studio", text: "Create polished social content for your business.", tone: "violet" },
  { href: "/reply", icon: "↗", tag: "CUSTOMER CARE", title: "Reply Assistant", text: "Prepare clear, helpful replies to customer messages.", tone: "teal" },
  { href: "/write", icon: "T", tag: "PRODUCTIVITY", title: "Writing Lab", text: "Rewrite, translate and improve everyday writing.", tone: "indigo" },
  { href: "/camera", icon: "◎", tag: "COMPUTER VISION", title: "AI Vision", text: "Understand products and visual information.", tone: "cyan" },
  { href: "/ledger", icon: "৳", tag: "FINANCE", title: "Smart Ledger", text: "Keep track of balances, payments and expenses.", tone: "green" },
  { href: "/orders", icon: "□", tag: "OPERATIONS", title: "Order Management", text: "Organise customer orders and their progress.", tone: "orange" },
  { href: "/shop", icon: "⌂", tag: "BUSINESS PROFILE", title: "My Business", text: "Manage the business details used across your tools.", tone: "slate" },
  { href: "/integrations", icon: "⌘", tag: "CONNECTIONS", title: "Integrations", text: "Connect Facebook and manage your business channels.", tone: "indigo" },
  { href: "/moderator", icon: "✉", tag: "CUSTOMER CARE", title: "Page Moderator", text: "Review Page activity and approve AI-assisted replies.", tone: "teal" },
];

export default function Home() {
  return (
    <main className="portfolio-home mx-auto w-full max-w-[1440px] px-4 pb-12 pt-7 sm:px-7 lg:px-10">
      <section className="portfolio-hero">
        <div className="portfolio-hero-copy">
          <div className="eyebrow"><span className="status-dot" /> PERSONAL AI WORKSPACE</div>
          <p className="portfolio-overline">HUMAN × INTELLIGENCE</p>
          <h1>Make work<br /><span>move forward.</span></h1>
          <p className="portfolio-intro">JITU AI brings practical AI tools and everyday business operations into one focused workspace. Create better content, respond to customers and stay organised.</p>
          <div className="portfolio-actions">
            <Link href="/chat" className="portfolio-primary">Open AI workspace <span>↗</span></Link>
            <Link href="/shop" className="portfolio-secondary">Configure business</Link>
          </div>
          <div className="portfolio-proof"><span>01 <small>UNIFIED WORKSPACE</small></span><span>10 <small>WORKSPACE MODULES</small></span><span>01 <small>CONNECTED EXPERIENCE</small></span></div>
        </div>
        <div className="portfolio-brand-card" aria-label="JITU AI brand identity">
          <div className="brand-card-top"><span>JITU AI</span><span>PRODUCT OVERVIEW / 001</span></div>
          <div className="brand-monogram" aria-hidden="true">J</div>
          <div className="brand-card-bottom"><strong>Human × Intelligence</strong><span>DESIGNED TO SUPPORT REAL WORK</span></div>
        </div>
      </section>

      <section className="portfolio-section">
        <div className="section-heading">
          <div><p className="portfolio-overline">WORKSPACE MODULES</p><h2>Tools for the work that matters.</h2><p>Choose a workspace to get started.</p></div>
          <span className="module-count">10 MODULES</span>
        </div>
        <div className="portfolio-tool-grid">
          {TOOLS.map((tool, index) => (
            <Link key={tool.href} href={tool.href} className="portfolio-tool-card">
              <div className="tool-card-heading"><span className={`portfolio-tool-icon tone-${tool.tone}`}>{tool.icon}</span><span className="tool-number">0{index + 1}</span></div>
              <p className="tool-category">{tool.tag}</p>
              <h3>{tool.title}</h3>
              <p className="tool-description">{tool.text}</p>
              <span className="tool-link">Open module <span>↗</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="portfolio-note">
        <div><p className="portfolio-overline">OUR APPROACH</p><h2>AI that assists. You stay in control.</h2></div>
        <p>JITU AI is built around useful workflows—not technology for its own sake. Review AI-generated drafts before sending or publishing them.</p>
      </section>
      <footer className="portfolio-footer"><span>© 2026 JITU AI · HUMAN × INTELLIGENCE</span><span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/data-deletion">Data deletion</Link></span></footer>
    </main>
  );
}
