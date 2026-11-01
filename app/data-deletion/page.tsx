import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Data Deletion Instructions", description: "How to request deletion of your JITU AI data." };

export default function DataDeletionPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14 text-slate-200">
      <Link href="/" className="text-sm text-cyan-300 hover:text-cyan-200">← Back to JITU AI</Link>
      <p className="mt-8 text-xs font-bold tracking-[.25em] text-cyan-300">JITU AI · PRIVACY</p>
      <h1 className="mt-3 text-4xl font-black text-white">User Data Deletion</h1>
      <p className="mt-3 text-sm text-slate-400">Effective date: November 1, 2026</p>
      <div className="mt-8 space-y-6 text-sm leading-7 text-slate-300">
        <p>You can request deletion of personal information and Facebook-related data associated with your use of JITU AI.</p>
        <section><h2 className="text-lg font-bold text-white">How to request deletion</h2><ol className="list-decimal space-y-2 pl-5"><li>Send an email to <a className="text-cyan-300 underline" href="mailto:agenderthegreat@gmail.com?subject=JITU%20AI%20data%20deletion%20request">agenderthegreat@gmail.com</a> with the subject “JITU AI data deletion request”.</li><li>Tell us the email address you use with JITU AI and, if relevant, the name or URL of the Facebook Page you connected. Do not send passwords, access tokens, or other secrets.</li><li>We may ask for reasonable information to verify that you control the account or data before processing the request.</li></ol></section>
        <section><h2 className="text-lg font-bold text-white">What happens next</h2><p>After verification, we will delete or de-identify the personal and integration data we control, including stored Facebook connection credentials and associated integration event records, unless retention is required by law or necessary to resolve security, fraud, or legal issues. We aim to respond within 30 days and will tell you if a lawful exception or additional time applies.</p></section>
        <section><h2 className="text-lg font-bold text-white">Disconnect first (optional)</h2><p>If you can access JITU AI, you may disconnect your Facebook Page from the Integrations area. Disconnecting revokes the JITU AI connection in the app where supported, but a separate deletion request is needed to ask us to erase stored data.</p></section>
        <section><h2 className="text-lg font-bold text-white">Facebook data</h2><p>You can also manage permissions for JITU AI in your Facebook settings. Removing app access through Facebook does not automatically send us a deletion request; please email us as described above if you want JITU AI to delete stored data.</p></section>
        <p>For questions, contact <a className="text-cyan-300 underline" href="mailto:agenderthegreat@gmail.com">agenderthegreat@gmail.com</a>.</p>
      </div>
    </main>
  );
}
