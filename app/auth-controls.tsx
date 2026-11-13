"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthControls({ language = "en" }: { language?: "en" | "bn" }) {
  const router = useRouter();
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active) setIsSignedIn(Boolean(data?.user?.id));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Always move to the sign-in screen if the network is unavailable.
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  if (!isSignedIn) return null;

  return <button type="button" onClick={logout} className="auth-control-button">{language === "bn" ? "লগ আউট" : "Log out"}</button>;
}
