"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardLiveData from "./dashboard-live-data";
import RetailDashboardSummary from "./retail-dashboard-summary";
import ModernFlowMark from "../components/brand/ModernFlowMark";
import BusinessCoreVisual from "../components/dashboard/BusinessCoreVisual";

type Language = "en" | "bn";

const COPY = {
  en: {
    businessName: "My Business", workspaceOverview: "Workspace overview", businessProfile: "Business profile", copilot: "Your business co-pilot", humanIntelligence: "HUMAN × INTELLIGENCE",
    breadcrumb: "Workspace", glance: "YOUR BUSINESS, AT A GLANCE", manageWorkspace: "Manage workspace", heroEyebrow: "BUSINESS PULSE · READY FOR TODAY",
    heroLine1: "Your business", heroLine2: "in full focus.", heroDescription: "Sales, stock and customer work—brought into one clear view.",
    startWithJitu: "Start with JITU AI", setupBusiness: "Set up your business", snapshot: "BUSINESS SNAPSHOT", performance: "Performance overview", keyNumbers: "Your key business numbers in one place.", openFinance: "Open finance",
    quickActions: "QUICK ACTIONS", moveWork: "Move work forward", commonTask: "Start a common task without searching through menus.", shortcuts: "04 SHORTCUTS", notSure: "Not sure where to start?", askDescription: "Describe what you need. JITU AI can help prepare the next step.",
    businessTools: "BUSINESS TOOLS", yourWorkspace: "Your workspace", everydayAreas: "Jump into the areas you use every day.", manageConnections: "Manage connected services", privacy: "Privacy", terms: "Terms", dataDeletion: "Data deletion",
    navGroups: [{ label: "WORKSPACE", items: [{ href: "/", icon: "home", label: "Overview", active: true }, { href: "/chat", icon: "sparkles", label: "AI Assistant" }, { href: "/post", icon: "file", label: "Post Studio" }, { href: "/reply", icon: "reply", label: "Reply Assistant" }, { href: "/write", icon: "type", label: "Writing Lab" }, { href: "/camera", icon: "scan", label: "AI Vision" }] }, { label: "BUSINESS", items: [{ href: "/ledger", icon: "wallet", label: "Finance & Ledger" }, { href: "/retail", icon: "store", label: "Retail Business OS" }, { href: "/orders", icon: "package", label: "Orders" }, { href: "/shop", icon: "building", label: "Business profile" }] }, { label: "CONNECTIONS", items: [{ href: "/integrations", icon: "plug", label: "Integrations" }, { href: "/moderator", icon: "message", label: "Page Moderator" }] }],
    shortcutsData: [{ href: "/chat", icon: "sparkles", title: "Ask JITU AI", description: "Get help with everyday business tasks", tone: "blue" }, { href: "/post", icon: "file", title: "Create a post", description: "Prepare content for your social pages", tone: "violet" }, { href: "/reply", icon: "reply", title: "Reply to a customer", description: "Draft a clear customer response", tone: "teal" }, { href: "/ledger", icon: "wallet", title: "Record a transaction", description: "Add a payment, due or expense", tone: "amber" }],
    toolsData: [{ href: "/orders", icon: "package", title: "Order management", description: "Track new, confirmed and delivered orders", meta: "FULFILMENT" }, { href: "/ledger", icon: "wallet", title: "Finance & ledger", description: "Review customer dues, payments and expenses", meta: "CASH FLOW" }, { href: "/moderator", icon: "message", title: "Page moderator", description: "Review incoming events and prepare replies", meta: "CUSTOMER CARE" }],
  },
  bn: {
    businessName: "আমার ব্যবসা", workspaceOverview: "ওয়ার্কস্পেস ওভারভিউ", businessProfile: "ব্যবসার প্রোফাইল", copilot: "আপনার ব্যবসার সহকারী", humanIntelligence: "মানুষ × বুদ্ধিমত্তা",
    breadcrumb: "ওয়ার্কস্পেস", glance: "এক নজরে আপনার ব্যবসা", manageWorkspace: "ওয়ার্কস্পেস পরিচালনা", heroEyebrow: "আজকের ব্যবসার চিত্র",
    heroLine1: "আপনার ব্যবসা", heroLine2: "এবার এক নজরে।", heroDescription: "বিক্রি, স্টক আর কাস্টমারের কাজ—সবকিছু এক জায়গায়।",
    startWithJitu: "JITU AI দিয়ে শুরু করুন", setupBusiness: "ব্যবসা সেটআপ করুন", snapshot: "ব্যবসার চিত্র", performance: "কার্যক্রমের সারসংক্ষেপ", keyNumbers: "গুরুত্বপূর্ণ ব্যবসায়িক হিসাব এক জায়গায়।", openFinance: "হিসাব খুলুন",
    quickActions: "দ্রুত কাজ", moveWork: "কাজ এগিয়ে নিন", commonTask: "মেনুতে খোঁজাখুঁজি না করে পরিচিত কাজ শুরু করুন।", shortcuts: "৪টি শর্টকাট", notSure: "কোথা থেকে শুরু করবেন বুঝতে পারছেন না?", askDescription: "আপনার প্রয়োজনটি লিখুন। পরের ধাপ প্রস্তুত করতে JITU AI সাহায্য করবে।",
    businessTools: "ব্যবসার টুল", yourWorkspace: "আপনার ওয়ার্কস্পেস", everydayAreas: "প্রতিদিনের কাজের জায়গাগুলোতে দ্রুত যান।", manageConnections: "সংযুক্ত সেবা পরিচালনা", privacy: "গোপনীয়তা", terms: "শর্তাবলি", dataDeletion: "তথ্য মুছুন",
    navGroups: [{ label: "ওয়ার্কস্পেস", items: [{ href: "/", icon: "home", label: "ওভারভিউ", active: true }, { href: "/chat", icon: "sparkles", label: "এআই সহায়ক" }, { href: "/post", icon: "file", label: "পোস্ট স্টুডিও" }, { href: "/reply", icon: "reply", label: "রিপ্লাই সহায়ক" }, { href: "/write", icon: "type", label: "রাইটিং ল্যাব" }, { href: "/camera", icon: "scan", label: "এআই ভিশন" }] }, { label: "ব্যবসা", items: [{ href: "/ledger", icon: "wallet", label: "হিসাব ও লেজার" }, { href: "/retail", icon: "store", label: "রিটেইল বিজনেস OS" }, { href: "/orders", icon: "package", label: "অর্ডার" }, { href: "/shop", icon: "building", label: "ব্যবসার প্রোফাইল" }] }, { label: "সংযোগ", items: [{ href: "/integrations", icon: "plug", label: "ইন্টিগ্রেশন" }, { href: "/moderator", icon: "message", label: "পেজ মডারেটর" }] }],
    shortcutsData: [{ href: "/chat", icon: "sparkles", title: "JITU AI-কে জিজ্ঞেস করুন", description: "প্রতিদিনের ব্যবসায়িক কাজে সহায়তা নিন", tone: "blue" }, { href: "/post", icon: "file", title: "পোস্ট তৈরি করুন", description: "সামাজিক পেজের জন্য কনটেন্ট তৈরি করুন", tone: "violet" }, { href: "/reply", icon: "reply", title: "কাস্টমারকে উত্তর দিন", description: "পরিষ্কার ও ভদ্র উত্তর তৈরি করুন", tone: "teal" }, { href: "/ledger", icon: "wallet", title: "লেনদেন লিখুন", description: "পেমেন্ট, বাকি বা খরচ যোগ করুন", tone: "amber" }],
    toolsData: [{ href: "/orders", icon: "package", title: "অর্ডার ব্যবস্থাপনা", description: "নতুন, নিশ্চিত ও ডেলিভারি হওয়া অর্ডার দেখুন", meta: "অর্ডার" }, { href: "/ledger", icon: "wallet", title: "হিসাব ও লেজার", description: "কাস্টমারের বাকি, পেমেন্ট ও খরচ পর্যালোচনা করুন", meta: "নগদ প্রবাহ" }, { href: "/moderator", icon: "message", title: "পেজ মডারেটর", description: "আসা মেসেজ দেখুন এবং উত্তর তৈরি করুন", meta: "কাস্টমার সেবা" }],
  },
} as const;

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
  const [language, setLanguage] = useState<Language>("en");
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem("jitu-ai-dashboard-language");
    if (savedLanguage === "bn") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLanguage("bn");
      document.documentElement.lang = "bn";
    }
  }, []);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMoreOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMoreOpen]);

  const t = COPY[language];
  function toggleLanguage() {
    const nextLanguage: Language = language === "en" ? "bn" : "en";
    window.localStorage.setItem("jitu-ai-dashboard-language", nextLanguage);
    document.documentElement.lang = nextLanguage;
    setLanguage(nextLanguage);
  }
  const mobilePrimaryItems = [
    { href: "/", icon: "home", label: language === "bn" ? "হোম" : "Home", fullLabel: t.navGroups[0].items[0].label },
    { href: "/retail", icon: "store", label: language === "bn" ? "রিটেইল" : "Retail", fullLabel: t.navGroups[1].items[1].label },
    { href: "/orders", icon: "package", label: language === "bn" ? "অর্ডার" : "Orders", fullLabel: t.navGroups[1].items[2].label },
    { href: "/chat", icon: "sparkles", label: language === "bn" ? "এআই" : "AI", fullLabel: t.navGroups[0].items[1].label },
  ];
  const mobilePrimaryRoutes = mobilePrimaryItems.map((item) => item.href);
  const mobileMoreItems = [
    { href: "/post", icon: "file", label: t.navGroups[0].items[2].label },
    { href: "/reply", icon: "reply", label: t.navGroups[0].items[3].label },
    { href: "/write", icon: "type", label: t.navGroups[0].items[4].label },
    { href: "/camera", icon: "scan", label: t.navGroups[0].items[5].label },
    { href: "/ledger", icon: "wallet", label: t.navGroups[1].items[0].label },
    { href: "/shop", icon: "building", label: t.navGroups[1].items[3].label },
    { href: "/integrations", icon: "plug", label: t.navGroups[2].items[0].label },
    { href: "/moderator", icon: "message", label: t.navGroups[2].items[1].label },
  ];

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar" aria-label="Dashboard sidebar">
        <Link href="/" className="dashboard-brand">
          <ModernFlowMark size={42} className="dashboard-brand-mark" />
          <span><strong>JITU AI</strong><small>BUSINESS WORKSPACE</small></span>
        </Link>
        <div className="sidebar-business">
          <span className="business-avatar">B</span>
          <span><strong>{t.businessName}</strong><small>{t.workspaceOverview}</small></span>
          <span className="sidebar-chevron">⌄</span>
        </div>
        <div className="sidebar-navigation">
          {t.navGroups.map((group) => (
            <div className="sidebar-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => (
                <Link key={item.href} href={item.href} className={item.href === "/" ? "sidebar-link active" : "sidebar-link"}>
                  <span className="sidebar-link-icon"><DashboardIcon name={item.icon} /></span><span>{item.label}</span>
                  {item.href === "/" && <span className="sidebar-active-dot" />}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-ai-status"><span className="sidebar-status-orb">✳</span><span><strong>JITU AI</strong><small>{t.copilot}</small></span><span className="sidebar-online-dot" /></div>
          <p>{t.humanIntelligence}</p>
        </div>
      </aside>

      {mobileMoreOpen && (
        <>
          <button
            type="button"
            className="dashboard-mobile-more-backdrop"
            aria-label={language === "bn" ? "মেনু বন্ধ করুন" : "Close menu"}
            onClick={() => setMobileMoreOpen(false)}
          />
          <section
            id="dashboard-mobile-more"
            className="dashboard-mobile-more"
            role="region"
            aria-label={language === "bn" ? "আরও ওয়ার্কস্পেস মেনু" : "More workspace menu"}
          >
            <div className="dashboard-mobile-more-heading">
              <div>
                <span className="dashboard-eyebrow">{language === "bn" ? "ব্যবসার কাজ" : "YOUR WORKSPACE"}</span>
                <strong>{language === "bn" ? "আরও বিভাগ" : "More workspace tools"}</strong>
              </div>
              <button type="button" onClick={() => setMobileMoreOpen(false)} aria-label={language === "bn" ? "বন্ধ করুন" : "Close"}>×</button>
            </div>
            <div className="dashboard-mobile-more-grid">
              {mobileMoreItems.map((item) => (
                <Link key={item.href} href={item.href} className="dashboard-mobile-more-link" onClick={() => setMobileMoreOpen(false)}>
                  <span className="dashboard-mobile-more-icon"><DashboardIcon name={item.icon} size={18} /></span>
                  <span>{item.label}</span>
                  <span className="dashboard-mobile-more-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      <nav className="dashboard-mobile-nav" aria-label={language === "bn" ? "মোবাইল নেভিগেশন" : "Mobile navigation"}>
        {mobilePrimaryItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={item.href === "/" ? "dashboard-mobile-nav-item active" : "dashboard-mobile-nav-item"}
            aria-label={item.fullLabel}
            aria-current={item.href === "/" ? "page" : undefined}
            title={item.fullLabel}
          >
            <span className="dashboard-mobile-nav-icon"><DashboardIcon name={item.icon} size={19} /></span>
            <small>{item.label}</small>
          </Link>
        ))}
        <button
          type="button"
          className={mobileMoreOpen ? "dashboard-mobile-nav-item active" : "dashboard-mobile-nav-item"}
          aria-label={language === "bn" ? "আরও কাজ খুলুন" : "More workspace tools"}
          aria-controls="dashboard-mobile-more"
          aria-expanded={mobileMoreOpen}
          aria-haspopup="true"
          onClick={() => setMobileMoreOpen((open) => !open)}
        >
          <span className="dashboard-mobile-more-dots" aria-hidden="true">•••</span>
          <small>{language === "bn" ? "আরও" : "More"}</small>
        </button>
      </nav>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb"><span>{t.breadcrumb}</span><span>/</span><strong>{t.navGroups[0].items[0].label}</strong></div>
          <div className="dashboard-topbar-actions">
            <button type="button" className="dashboard-language-toggle" onClick={toggleLanguage} aria-label={language === "en" ? "বাংলায় দেখুন" : "Switch to English"} title={language === "en" ? "বাংলায় দেখুন" : "Switch to English"}>
              {language === "en" ? "বাংলা" : "EN"}
            </button>
            <span className="dashboard-date-label">{t.glance}</span>
            <Link href="/shop" className="dashboard-profile" aria-label={t.businessProfile}><span className="profile-avatar">J</span><span><strong>{t.businessProfile}</strong><small>{t.manageWorkspace}</small></span><span className="profile-arrow">↗</span></Link>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome">
            <div className="welcome-copy">
              <span className="dashboard-eyebrow"><span className="welcome-live-dot" /> {t.heroEyebrow}</span>
              <h1>{t.heroLine1}<br /><span>{t.heroLine2}</span></h1>
              <p>{t.heroDescription}</p>
              <div className="welcome-actions">
                <Link href="/chat" className="dashboard-primary-button"><span>✳</span> {t.startWithJitu} <span className="button-arrow">↗</span></Link>
                <Link href="/shop" className="dashboard-secondary-button">{t.setupBusiness}</Link>
              </div>
            </div>
            <BusinessCoreVisual language={language} />
            <div className="welcome-index"><span>JITU AI</span><span>01 / WORKSPACE</span></div>
          </section>

          <section className="dashboard-section">
            <div className="dashboard-section-heading">
              <div><span className="dashboard-eyebrow">{t.snapshot}</span><h2>{t.performance}</h2><p>{t.keyNumbers}</p></div>
              <Link href="/ledger" className="dashboard-text-link">{t.openFinance} <span>↗</span></Link>
            </div>
            <DashboardLiveData language={language} />
          </section>

          <RetailDashboardSummary language={language} />

          <section className="dashboard-lower-grid">
            <div className="dashboard-panel quick-panel">
              <div className="dashboard-section-heading compact-heading">
                <div><span className="dashboard-eyebrow">{t.quickActions}</span><h2>{t.moveWork}</h2><p>{t.commonTask}</p></div>
                <span className="panel-count">{t.shortcuts}</span>
              </div>
              <div className="dashboard-shortcut-grid">
                {t.shortcutsData.map((item) => (
                  <Link href={item.href} className="dashboard-shortcut" key={item.href}>
                    <span className={`shortcut-icon shortcut-${item.tone}`}><DashboardIcon name={item.icon} size={19} /></span>
                    <span className="shortcut-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
                    <span className="shortcut-arrow">↗</span>
                  </Link>
                ))}
              </div>
              <Link href="/chat" className="dashboard-ai-prompt">
                <span className="dashboard-ai-prompt-icon">✳</span>
                <span><strong>{t.notSure}</strong><small>{t.askDescription}</small></span>
                <span className="dashboard-ai-prompt-arrow">↗</span>
              </Link>
            </div>
            <div className="dashboard-panel tools-panel">
              <div className="dashboard-section-heading compact-heading">
                <div><span className="dashboard-eyebrow">{t.businessTools}</span><h2>{t.yourWorkspace}</h2><p>{t.everydayAreas}</p></div>
              </div>
              <div className="dashboard-tool-list">
                {t.toolsData.map((item) => (
                  <Link href={item.href} className="dashboard-tool-link" key={item.href}>
                    <span className="dashboard-tool-icon"><DashboardIcon name={item.icon} size={18} /></span>
                    <span className="dashboard-tool-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
                    <span className="dashboard-tool-meta">{item.meta}</span>
                    <span className="dashboard-tool-arrow">↗</span>
                  </Link>
                ))}
              </div>
              <Link href="/integrations" className="dashboard-integrations-link"><span className="integration-link-dot" /> {t.manageConnections} <span>↗</span></Link>
            </div>
          </section>

          <footer className="dashboard-footer"><span>© 2026 JITU AI · {t.humanIntelligence}</span><span><Link href="/privacy">{t.privacy}</Link><Link href="/terms">{t.terms}</Link><Link href="/data-deletion">{t.dataDeletion}</Link></span></footer>
        </div>
      </div>
    </main>
  );
}
