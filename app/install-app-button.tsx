"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallAppButton() {
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setHelpOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function showInstructions() {
    const userAgent = navigator.userAgent;
    setIos(/iPhone|iPad|iPod/i.test(userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    setHelpOpen(true);
  }

  async function install() {
    if (!installPrompt) {
      showInstructions();
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === "accepted") setInstalled(true);
      else showInstructions();
    } catch {
      setInstallPrompt(null);
      showInstructions();
    }
  }

  if (installed) return null;

  return <>
    <button className="install-app-button" type="button" onClick={() => void install()}>
      <span aria-hidden="true">↓</span> Install · ইনস্টল
    </button>
    {helpOpen && <div className="install-app-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setHelpOpen(false); }}>
      <section className="install-app-dialog" role="dialog" aria-modal="true" aria-labelledby="install-app-title">
        <button className="install-app-close" type="button" onClick={() => setHelpOpen(false)} aria-label="Close install instructions">×</button>
        <p className="install-app-eyebrow">JITU AI · RETAIL BUSINESS OS</p>
        <h2 id="install-app-title">Install JITU AI on your phone</h2>
        <p className="install-app-bangla">JITU AI ফোনের Home Screen-এ যোগ করুন:</p>
        <ol>
          {ios ? <>
            <li>Browser-এর <strong>Share / শেয়ার</strong> বোতাম চাপুন।</li>
            <li><strong>Add to Home Screen / হোম স্ক্রিনে যোগ</strong> বেছে <strong>Add / যোগ</strong> চাপুন।</li>
            <li>Home Screen-এর নতুন JITU AI আইকন থেকে অ্যাপটি খুলুন।</li>
          </> : <>
            <li>Chrome-এর ওপরের ডান পাশের <strong>⋮</strong> মেনু চাপুন।</li>
            <li><strong>Install app</strong> অথবা <strong>Add to Home screen</strong> চাপুন।</li>
            <li>Install নিশ্চিত করে Home Screen থেকে JITU AI খুলুন।</li>
          </>}
        </ol>
        <p className="install-app-note">আপনার অ্যাকাউন্ট ও ব্যবসার তথ্য JITU AI-তে অনলাইনে সিঙ্ক হবে।</p>
        <button className="install-app-done" type="button" onClick={() => setHelpOpen(false)}>Got it · বুঝেছি</button>
      </section>
    </div>}
  </>;
}

