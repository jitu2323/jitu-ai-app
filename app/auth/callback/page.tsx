"use client";
import { useEffect, useState } from "react";
export default function AuthCallback() {
  const [message, setMessage] = useState("Completing secure sign-in…");
  useEffect(() => {
    let active = true;
    async function finish() {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const error = hash.get("error_description") || hash.get("error");
      if (error) { setMessage(decodeURIComponent(error.replace(/\+/g, " "))); return; }
      const access_token = hash.get("access_token") || "";
      const refresh_token = hash.get("refresh_token") || "";
      if (!access_token || !refresh_token) { setMessage("Sign-in could not be completed. Please try again."); return; }
      try {
        const response = await fetch("/api/auth/oauth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ access_token, refresh_token }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Sign-in failed.");
        window.history.replaceState({}, "", "/auth/callback");
        window.location.replace("/");
      } catch (e) { if (active) setMessage(e instanceof Error ? e.message : "Sign-in failed."); }
    }
    finish();
    return () => { active = false; };
  }, []);
  return <main className="mx-auto flex min-h-[80vh] max-w-md items-center justify-center p-6"><p role="status">{message}</p></main>;
}
