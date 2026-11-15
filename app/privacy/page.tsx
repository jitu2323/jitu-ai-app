import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy Policy", description: "How JITU AI handles account and connected business data." };

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14 text-slate-200">
      <Link href="/" className="text-sm text-cyan-300 hover:text-cyan-200">← Back to JITU AI</Link>
      <p className="mt-8 text-xs font-bold tracking-[.25em] text-cyan-300">JITU AI · LEGAL</p>
      <h1 className="mt-3 text-4xl font-black text-white">Privacy Policy</h1>
      <p className="mt-3 text-sm text-slate-400">Effective date: November 15, 2026</p>
      <div className="mt-8 space-y-6 text-sm leading-7 text-slate-300">
        <p>This policy explains how JITU AI (“we”, “our”, or “the service”) handles information when you use the JITU AI website and choose to connect a Facebook Page or another supported service.</p>
        <section><h2 className="text-lg font-bold text-white">Information we may process</h2><p>Depending on the features you use and permissions you grant, we may process your contact and sign-in information, identifiers for your connected Facebook account and Page, Page names and access tokens, and Page content or interactions needed to provide the features you request (such as messages, comments, and webhook events). We may also process information you enter into JITU AI and basic technical/security logs.</p></section>
        <section><h2 className="text-lg font-bold text-white">How we use information</h2><p>We use information to authenticate you, connect and manage the Page you select, display relevant Page activity, provide requested AI-assisted drafts, maintain security, troubleshoot the service, and comply with legal obligations. Auto-replies are off by default. If a Page owner enables FAQ mode, JITU AI matches incoming text against saved triggers and can send only the owner-written answer. FAQ mode does not send the incoming message to Gemini. If the owner enables AI mode, the incoming message and the owner-provided business facts and FAQs are sent to Google Gemini to assess and generate a concise reply. Only routine replies grounded in those facts may be sent automatically; sensitive, unclear, complaint, or unsupported messages stay for human review. AI may make mistakes. Human moderation actions still require an individual approval.</p></section>
        <section><h2 className="text-lg font-bold text-white">Sharing and service providers</h2><p>We do not sell personal information. Information may be processed by infrastructure and technology providers that help operate JITU AI. When AI reply mode is enabled, incoming customer text and the business information supplied for that feature are sent to Google Gemini for processing and are subject to Google’s Gemini API terms, privacy, and abuse-monitoring practices. When you connect Facebook, data is also handled under Meta’s applicable terms and policies. Information may also be disclosed when required by law or to protect the service and its users.</p></section>
        <section><h2 className="text-lg font-bold text-white">Storage and security</h2><p>We use reasonable technical and organizational safeguards, including server-side handling of integration credentials. Auto-reply duplicate and sender-cooldown records contain keyed identifiers rather than message text. They are cleaned up after 30 days when a subsequent Page webhook is processed, so they may remain longer if the Page receives no further events. No internet service can guarantee absolute security. We retain other information only for as long as needed to provide the service, meet legitimate operational needs, or comply with law. Disconnecting a Page stops the integration; it does not necessarily erase previously stored records.</p></section>
        <section><h2 className="text-lg font-bold text-white">Your choices and deletion</h2><p>You can disable auto-replies, switch between FAQ and AI mode, or edit the approved business facts, triggers, and answers from the Page Moderator area. You can also disconnect a connected Page from Integrations. You can request deletion of information associated with your use of JITU AI by following our <Link className="text-cyan-300 underline" href="/data-deletion">data deletion instructions</Link>.</p></section>
        <section><h2 className="text-lg font-bold text-white">Children and changes</h2><p>JITU AI is not intended for children under 13. We may update this policy as the service changes. The effective date above will be updated when a material revision is made.</p></section>
        <section><h2 className="text-lg font-bold text-white">Contact</h2><p>For privacy questions, contact <a className="text-cyan-300 underline" href="mailto:agenderthegreat@gmail.com">agenderthegreat@gmail.com</a>.</p></section>
      </div>
    </main>
  );
}
