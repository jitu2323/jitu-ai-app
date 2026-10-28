"use client";

import { useState } from "react";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!password || loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.href = "/";
        return;
      }
      setError(
        res.status === 429
          ? "Too many tries. Please wait a few minutes."
          : "Wrong password."
      );
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-4 text-center">
      <h1 className="text-4xl font-bold">JITU AI</h1>
      <p className="text-sm text-gray-500">
        Private preview. Please enter the password.
      </p>
      <input
        type="password"
        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
      />
      <button
        className="rounded-xl bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
        onClick={submit}
        disabled={loading || !password}
      >
        {loading ? "Checking..." : "Enter"}
      </button>
      {error && <p className="text-red-600">{error}</p>}
    </main>
  );
}