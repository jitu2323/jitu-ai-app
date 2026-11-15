"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useJituTheme } from "../../lib/useJituTheme";

type Language = "en" | "bn";
type Page = { id: string; name: string; tasks?: string[]; connected?: boolean };
type FacebookStatus = {
  connected: boolean;
  configured: boolean;
  authRequired?: boolean;
  unavailable?: boolean;
  page?: Page;
};
type PageListState = "not-loaded" | "empty" | "ready" | "error";

const COPY = {
  en: {
    workspace: "← JITU AI workspace", eyebrow: "BUSINESS CONNECTIONS", title: "Connect your business",
    intro: "Connect only the services you use. Each provider shows whether it is ready, connected, or still being built.",
    facebook: "Facebook Page Moderator", facebookDetail: "Messenger · Comments · Page events",
    connected: "Connected", notConnected: "Not connected", ready: "Ready to connect", setupNeeded: "Admin setup needed",
    checking: "Checking connection…", checkFailed: "Could not check connection", signIn: "Sign in to connect your Facebook Page.",
    steps: "1. Sign in to Facebook. 2. Choose a Page you manage. 3. Review and approve the requested permissions. You can disconnect at any time.",
    opening: "Opening Facebook…", continueFacebook: "Continue with Facebook", adminSetup: "The JITU AI administrator must finish the Meta app setup and review before Page owners can connect.",
    connectedPage: "CONNECTED PAGE", pageId: "Page ID", disconnect: "Disconnect Page", disconnectConfirm: "Disconnect this Facebook Page from JITU AI?",
    choosePage: "Choose a Facebook Page", selectPage: "Select a Page…", connectSelected: "Connect selected Page",
    noPages: "No Facebook Pages are available to this account. Sign in with the Facebook profile that manages your business Page, or ask a Page admin to grant this profile access.",
    pagesUnavailable: "JITU AI could not load your Facebook Pages. Reconnect Facebook and check that this profile has Page access.",
    authorized: "Facebook authorization succeeded. Choose a Page below if one is available.",
    pageConnected: "Page connected. JITU AI can receive events allowed by the permissions you approved.", webhookSetup: "Page connected, but Meta webhook subscription failed. Check the Page permissions and webhook setup.",
    disconnected: "Facebook Page disconnected from this JITU AI account.", connectFailed: "Could not start Facebook connection. Please try again.",
    pageFailed: "Could not connect that Page. Reconnect Facebook and try again.", disconnectFailed: "Could not disconnect the Page. Please try again.",
    permissionDenied: "Facebook permissions were not approved.", invalidState: "The Facebook sign-in expired. Start the connection again.",
    tokenFailed: "Facebook could not complete authorization. Try connecting again.", profileFailed: "Could not verify the Facebook account. Try again.",
    adminRequired: "The Facebook connection is not configured by the JITU AI administrator yet.",
    moderator: "Open Moderator Inbox →", controls: "Human-approved actions · optional FAQ or AI auto-replies", controlsDetail: "Comment moderation remains human-approved. Page owners may opt in to exact FAQ answers or AI replies grounded in their business facts. Auto-replies are off by default; sensitive or uncertain questions stay manual.",
    approvalFirst: "Approval required", otherTitle: "More business connections", otherIntro: "These providers are listed for transparency. They do not have a working connection in JITU AI yet.",
    planned: "Planned · not connected", whatsapp: "WhatsApp Business", whatsappDetail: "Messaging API and approved templates are not implemented.",
    bkash: "bKash", bkashDetail: "Checkout and payment verification are not connected.", nagad: "Nagad", nagadDetail: "Checkout and payment verification are not connected.",
    courier: "Courier services", courierDetail: "Shipment booking and tracking APIs are not connected.", sheets: "Google Sheets", sheetsDetail: "Export and synchronization are not implemented.",
    language: "বাংলা", themeDark: "Dark mode", themeLight: "Light mode",
  },
  bn: {
    workspace: "← JITU AI ওয়ার্কস্পেস", eyebrow: "ব্যবসার সংযোগ", title: "ব্যবসার সেবা সংযুক্ত করুন",
    intro: "আপনার ব্যবহৃত সেবাগুলোই সংযুক্ত করুন। প্রতিটি সেবার অবস্থা—প্রস্তুত, সংযুক্ত, অথবা এখনো তৈরি হচ্ছে—স্পষ্টভাবে দেখানো হবে।",
    facebook: "Facebook Page Moderator", facebookDetail: "Messenger · কমেন্ট · পেজের কার্যক্রম",
    connected: "সংযুক্ত", notConnected: "এখনো সংযুক্ত নয়", ready: "সংযোগের জন্য প্রস্তুত", setupNeeded: "অ্যাডমিন সেটআপ দরকার",
    checking: "সংযোগের অবস্থা দেখা হচ্ছে…", checkFailed: "সংযোগের অবস্থা দেখা যায়নি", signIn: "Facebook Page সংযোগ করতে আগে JITU AI-তে লগইন করুন।",
    steps: "১. Facebook-এ লগইন করুন। ২. আপনার পরিচালিত Page বাছুন। ৩. চাওয়া permission দেখে অনুমোদন দিন। যেকোনো সময় সংযোগ বিচ্ছিন্ন করতে পারবেন।",
    opening: "Facebook খোলা হচ্ছে…", continueFacebook: "Facebook দিয়ে চালিয়ে যান", adminSetup: "Page সংযোগ চালুর আগে JITU AI অ্যাডমিনকে Meta অ্যাপ সেটআপ ও রিভিউ সম্পন্ন করতে হবে।",
    connectedPage: "সংযুক্ত PAGE", pageId: "Page ID", disconnect: "Page বিচ্ছিন্ন করুন", disconnectConfirm: "এই Facebook Page-টি JITU AI থেকে বিচ্ছিন্ন করবেন?",
    choosePage: "Facebook Page বাছুন", selectPage: "একটি Page নির্বাচন করুন…", connectSelected: "নির্বাচিত Page সংযুক্ত করুন",
    noPages: "এই Facebook account-এ কোনো Page পাওয়া যায়নি। আপনার ব্যবসার Page পরিচালনা করেন এমন Facebook profile দিয়ে লগইন করুন, অথবা Page admin-কে এই profile-এ access দিতে বলুন।",
    pagesUnavailable: "JITU AI আপনার Facebook Page তালিকা আনতে পারেনি। Facebook আবার সংযুক্ত করুন এবং এই profile-এ Page access আছে কি না দেখুন।",
    authorized: "Facebook অনুমোদন সম্পন্ন হয়েছে। Page পাওয়া গেলে নিচে সেটি বেছে নিন।",
    pageConnected: "Page সংযুক্ত হয়েছে। আপনার অনুমোদিত permission অনুযায়ী JITU AI এখন event পেতে পারবে।", webhookSetup: "Page সংযুক্ত হয়েছে, তবে Meta webhook চালু হয়নি। Page permission ও webhook setup যাচাই করুন।",
    disconnected: "এই JITU AI অ্যাকাউন্ট থেকে Facebook Page বিচ্ছিন্ন হয়েছে।", connectFailed: "Facebook সংযোগ শুরু হয়নি। আবার চেষ্টা করুন।",
    pageFailed: "Page সংযুক্ত করা যায়নি। Facebook আবার সংযুক্ত করে চেষ্টা করুন।", disconnectFailed: "Page বিচ্ছিন্ন করা যায়নি। আবার চেষ্টা করুন।",
    permissionDenied: "Facebook-এর permission অনুমোদন করা হয়নি।", invalidState: "Facebook সংযোগের সময়সীমা শেষ হয়েছে। আবার শুরু করুন।",
    tokenFailed: "Facebook অনুমোদন সম্পন্ন করতে পারেনি। আবার সংযোগ করুন।", profileFailed: "Facebook অ্যাকাউন্ট যাচাই করা যায়নি। আবার চেষ্টা করুন।",
    adminRequired: "JITU AI অ্যাডমিন এখনো Facebook সংযোগ সেটআপ করেননি।",
    moderator: "মডারেটর ইনবক্স খুলুন →", controls: "মানুষের অনুমোদন · ঐচ্ছিক FAQ বা AI auto-reply", controlsDetail: "Comment moderation-এ মানুষের অনুমোদন লাগে। Page owner চাইলে হুবহু FAQ উত্তর বা business facts-ভিত্তিক AI reply চালু করতে পারেন। শুরুতে auto-reply বন্ধ থাকে; সংবেদনশীল বা অনিশ্চিত প্রশ্ন মানুষ দেখবেন।",
    approvalFirst: "অনুমোদন আবশ্যক", otherTitle: "অন্যান্য ব্যবসায়িক সংযোগ", otherIntro: "স্বচ্ছতার জন্য সেবাগুলো দেখানো হয়েছে। এগুলোর কার্যকর সংযোগ এখনো JITU AI-তে তৈরি হয়নি।",
    planned: "পরিকল্পনায় · সংযুক্ত নয়", whatsapp: "WhatsApp Business", whatsappDetail: "Messaging API ও অনুমোদিত template এখনো তৈরি হয়নি.",
    bkash: "bKash", bkashDetail: "Checkout ও পেমেন্ট যাচাই সংযুক্ত নয়।", nagad: "Nagad", nagadDetail: "Checkout ও পেমেন্ট যাচাই সংযুক্ত নয়।",
    courier: "কুরিয়ার সেবা", courierDetail: "পার্সেল বুকিং ও tracking API সংযুক্ত নয়।", sheets: "Google Sheets", sheetsDetail: "Export ও data sync এখনো তৈরি হয়নি।",
    language: "English", themeDark: "ডার্ক মোড", themeLight: "লাইট মোড",
  },
} as const;

const OTHER_PROVIDERS = [
  { key: "whatsapp", icon: "◉" },
  { key: "bkash", icon: "৳" },
  { key: "nagad", icon: "৳" },
  { key: "courier", icon: "↗" },
  { key: "sheets", icon: "▦" },
] as const;

function callbackMessage(code: string, t: (typeof COPY)[Language]) {
  if (code === "permission_denied") return t.permissionDenied;
  if (code === "invalid_state") return t.invalidState;
  if (code === "token_exchange_failed") return t.tokenFailed;
  if (code === "facebook_profile_failed") return t.profileFailed;
  if (code === "integration_not_configured") return t.adminRequired;
  return t.connectFailed;
}

export default function Integrations() {
  const [pages, setPages] = useState<Page[]>([]);
  const [pageListState, setPageListState] = useState<PageListState>("not-loaded");
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState<FacebookStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const { theme, toggleTheme } = useJituTheme();
  const t = COPY[language];

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/facebook/status", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401 || data.authRequired) {
        setStatus({ connected: false, configured: false, authRequired: true });
        setPages([]);
        setPageListState("not-loaded");
        return;
      }
      if (!response.ok) {
        setStatus({ connected: false, configured: false, unavailable: true });
        setPages([]);
        setPageListState("not-loaded");
        return;
      }
      setStatus(data);
      if (!data.connected && data.configured) {
        const pageResponse = await fetch("/api/facebook/pages", { cache: "no-store" });
        const pageData = await pageResponse.json();
        if (!pageResponse.ok || !Array.isArray(pageData.pages)) {
          setPages([]);
          setPageListState("error");
        } else {
          setPages(pageData.pages);
          setPageListState(pageData.pages.length > 0 ? "ready" : "empty");
        }
      } else {
        setPages([]);
        setPageListState("not-loaded");
      }
    } catch {
      setStatus({ connected: false, configured: false, unavailable: true });
      setPages([]);
      setPageListState("not-loaded");
    }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("jitu-ai-dashboard-language");
    const nextLanguage: Language = saved === "bn" ? "bn" : "en";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(nextLanguage);
    document.documentElement.lang = nextLanguage;
    const query = new URLSearchParams(location.search);
    if (query.get("connected") === "1") setMessage(COPY[nextLanguage].authorized);
    if (query.get("error")) setMessage(callbackMessage(query.get("error") || "", COPY[nextLanguage]));
    void refresh();
  }, [refresh]);

  function toggleLanguage() {
    const next: Language = language === "en" ? "bn" : "en";
    window.localStorage.setItem("jitu-ai-dashboard-language", next);
    document.documentElement.lang = next;
    setLanguage(next);
  }

  async function connect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/facebook/connect");
      const data = await response.json();
      if (response.status === 401) {
        setStatus({ connected: false, configured: false, authRequired: true });
        setMessage(t.signIn);
        setBusy(false);
        return;
      }
      if (response.status === 503) {
        setStatus({ connected: false, configured: false });
        setMessage(t.adminSetup);
        setBusy(false);
        return;
      }
      if (!response.ok || !data.url) throw new Error(t.connectFailed);
      window.location.assign(data.url);
    } catch {
      setMessage(t.connectFailed);
      setBusy(false);
    }
  }

  async function choosePage() {
    if (!selected) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/facebook/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId: selected }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(t.pageFailed);
      setMessage(data.webhookSubscribed === false ? t.webhookSetup : t.pageConnected);
      await refresh();
    } catch {
      setMessage(t.pageFailed);
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!window.confirm(t.disconnectConfirm)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/facebook/disconnect", { method: "POST" });
      if (!response.ok) throw new Error(t.disconnectFailed);
      setSelected("");
      setMessage(t.disconnected);
      await refresh();
    } catch {
      setMessage(t.disconnectFailed);
    } finally {
      setBusy(false);
    }
  }

  const facebookState = status?.connected ? t.connected
    : status?.authRequired ? t.notConnected
      : status?.unavailable ? t.checkFailed
        : status?.configured ? t.ready
          : status ? t.setupNeeded : t.checking;

  return <main className="integration-page mx-auto min-h-screen max-w-5xl p-4 sm:p-8">
    <div className="integration-toolbar">
      <Link href="/" className="text-sm text-cyan-300">{t.workspace}</Link>
      <div className="integration-controls">
        <button type="button" className="integration-locale-button" onClick={toggleLanguage}>{t.language}</button>
        <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme === "light" ? t.themeDark : t.themeLight}>
          <span className="theme-toggle-icon" aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>{theme === "light" ? t.themeDark : t.themeLight}
        </button>
      </div>
    </div>

    <header className="integration-header">
      <p className="integration-eyebrow">{t.eyebrow}</p>
      <h1>{t.title}</h1>
      <p>{t.intro}</p>
    </header>

    <section className="integration-panel">
      <div className="integration-panel-heading">
        <div className="integration-provider-icon facebook-icon" aria-hidden="true">f</div>
        <div className="integration-provider-title"><h2>{t.facebook}</h2><p>{t.facebookDetail}</p></div>
        <span className={`integration-status ${status?.connected ? "is-connected" : ""}`}>{facebookState}</span>
      </div>

      {status?.connected && status.page ? <div className="integration-connected-box">
        <p className="integration-connected-eyebrow">{t.connectedPage}</p>
        <p className="integration-page-name">{status.page.name}</p>
        <p className="integration-page-id">{t.pageId}: {status.page.id}</p>
        <button disabled={busy} onClick={disconnect} className="integration-disconnect">{t.disconnect}</button>
      </div> : <div className="integration-connect-section">
        <p className="integration-steps">{status?.authRequired ? t.signIn : t.steps}</p>
        <button onClick={connect} disabled={busy || !status?.configured || Boolean(status.authRequired) || Boolean(status.unavailable)} className="integration-primary-button">
          {busy ? t.opening : t.continueFacebook}
        </button>
        {status && !status.configured && !status.authRequired && !status.unavailable && <p className="integration-notice">{t.adminSetup}</p>}
      </div>}

      {pages.length > 0 && !status?.connected && <div className="integration-page-picker">
        <label htmlFor="page-choice">{t.choosePage}</label>
        <select id="page-choice" value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">{t.selectPage}</option>
          {pages.map(page => <option key={page.id} value={page.id}>{page.name}</option>)}
        </select>
        <button disabled={!selected || busy} onClick={choosePage} className="integration-primary-button">{t.connectSelected}</button>
      </div>}
      {!status?.connected && pageListState === "empty" && <p role="status" className="integration-message">{t.noPages}</p>}
      {!status?.connected && pageListState === "error" && <p role="status" className="integration-message">{t.pagesUnavailable}</p>}
      {message && <p role="status" className="integration-message">{message}</p>}
    </section>

    <div className="integration-support-grid">
      <section className="integration-support-card">
        <h2>{t.controls}</h2><p>{t.controlsDetail}</p><span>{t.approvalFirst}</span>
      </section>
    </div>

    <section className="integration-directory">
      <div className="integration-directory-heading"><h2>{t.otherTitle}</h2><p>{t.otherIntro}</p></div>
      <div className="integration-provider-grid">
        {OTHER_PROVIDERS.map(provider => <article className="integration-provider-card" key={provider.key}>
          <span className="integration-provider-icon" aria-hidden="true">{provider.icon}</span>
          <div><h3>{t[provider.key]}</h3><p>{t[`${provider.key}Detail`]}</p></div>
          <span className="integration-status is-planned">{t.planned}</span>
        </article>)}
      </div>
    </section>

    <Link href="/moderator" className="integration-moderator-link">{t.moderator}</Link>
  </main>;
}
