import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms of Service", description: "Terms for using JITU AI." };

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14 text-slate-200">
      <Link href="/" className="text-sm text-cyan-300 hover:text-cyan-200">← Back to JITU AI</Link>
      <p className="mt-8 text-xs font-bold tracking-[.25em] text-cyan-300">JITU AI · LEGAL</p>
      <h1 className="mt-3 text-4xl font-black text-white">Terms of Service</h1>
      <p className="mt-3 text-sm text-slate-400">Effective date: November 1, 2026</p>
      <div className="mt-8 space-y-6 text-sm leading-7 text-slate-300">
        <p>These Terms govern your use of JITU AI. By using the service, you agree to these Terms. If you do not agree, do not use JITU AI.</p>
        <section><h2 className="text-lg font-bold text-white">Use of the service</h2><p>You may use JITU AI only where permitted by law and in accordance with the terms and policies of any connected platform. You are responsible for your account, the Pages and business assets you connect, and ensuring you have authority to grant the requested permissions.</p></section>
        <section><h2 className="text-lg font-bold text-white">Connected platforms</h2><p>Facebook and other integrations are provided subject to the relevant platform’s availability, permissions, review requirements, and policies. JITU AI does not control those platforms and cannot guarantee uninterrupted access. You can disconnect an integration from the service.</p></section>
        <section><h2 className="text-lg font-bold text-white">AI outputs and moderation</h2><p>AI-generated replies, summaries, classifications, and other outputs may be inaccurate or incomplete. You must review outputs before relying on or sharing them. Unless a feature explicitly states otherwise and you authorize it, JITU AI does not automatically publish replies, delete content, or take moderation actions on your behalf.</p></section>
        <section><h2 className="text-lg font-bold text-white">Acceptable use</h2><p>You must not misuse the service, violate another person’s rights, attempt unauthorized access, interfere with platform systems, or use JITU AI to send unlawful, deceptive, abusive, or spam content.</p></section>
        <section><h2 className="text-lg font-bold text-white">Availability and changes</h2><p>We may modify, suspend, or discontinue features as the service develops. We will make reasonable efforts to keep the service available but do not promise uninterrupted or error-free operation.</p></section>
        <section><h2 className="text-lg font-bold text-white">Disclaimer and liability</h2><p>To the extent permitted by law, JITU AI is provided “as is” without warranties of any kind. To the extent permitted by law, we are not liable for indirect or consequential losses arising from use of the service. Nothing in these Terms limits rights that cannot legally be excluded.</p></section>
        <section><h2 className="text-lg font-bold text-white">Contact</h2><p>Questions about these Terms: <a className="text-cyan-300 underline" href="mailto:agenderthegreat@gmail.com">agenderthegreat@gmail.com</a>.</p></section>
      </div>
    </main>
  );
}
