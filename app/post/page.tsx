"use client";

import { useEffect, useState } from "react";
import { loadShop } from "../shop-info";

const TEMPLATES = [
  {
    label: "New product",
    text: "A new product has just arrived. Invite people to come and see it.",
  },
  {
    label: "Discount offer",
    text: "Special discount offer. Use [discount] and [last date] as placeholders.",
  },
  {
    label: "Eid special",
    text: "Eid special offer with Eid greetings to our customers.",
  },
  {
    label: "Weekend sale",
    text: "Weekend sale. Limited stock, so people should hurry.",
  },
  {
    label: "Back in stock",
    text: "A popular item is back in stock.",
  },
  {
    label: "Thank you",
    text: "A thank-you message to our loyal customers. No offer.",
  },
];

export default function PostGenerator() {
  const [shop, setShop] = useState("");
  const [product, setProduct] = useState("");
  const [phone, setPhone] = useState("");
  const [offer, setOffer] = useState("");
  const [tone, setTone] = useState("Friendly");
  const [language, setLanguage] = useState("Bangla");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const s = loadShop();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShop(s.name);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProduct(s.sells);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhone(s.phone);
  }, []);

  async function generate() {
    if (!product.trim() || loading) return;
    setLoading(true);
    setError("");
    setResult("");
    setCopied(false);

    const prompt = [
      "Write one Facebook post for a small shop. Write the post in " +
        language +
        ".",
      "Tone: " + tone + ".",
      "Shop name: " + (shop.trim() || "(not given, use [Shop Name])"),
      "What we sell: " + product.trim(),
      "Offer or occasion: " + (offer.trim() || "(none)"),
      "Contact phone: " + (phone.trim() || "[Phone Number]"),
      "Use a few emojis. Keep it short. Use the contact phone exactly as given. Do not invent prices or discounts that were not given. Return only the post text.",
    ].join("\n");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", text: prompt }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setResult(data.reply);
      }
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
    } catch {
      setError("Could not copy. Please select the text and copy it.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-bold">Post Generator</h1>
        <p className="text-sm text-gray-500">
          Make a Facebook post draft for your shop. Shop details come from My
          Shop.
        </p>
      </header>

      <div className="flex flex-col gap-2">
        <span className="text-sm">Quick templates</span>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.label}
              className="rounded-full border border-blue-600 px-3 py-1 text-sm text-blue-600"
              onClick={() => setOffer(t.text)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Shop name (optional)</span>
        <input
          className={inputClass}
          maxLength={100}
          value={shop}
          onChange={(e) => setShop(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">What do you sell?</span>
        <input
          className={inputClass}
          maxLength={300}
          placeholder="Example: smartphones and phone covers"
          value={product}
          onChange={(e) => setProduct(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Phone number for the post (optional)</span>
        <input
          className={inputClass}
          maxLength={30}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">
          Offer or occasion (click a template above, or write your own)
        </span>
        <input
          className={inputClass}
          maxLength={300}
          placeholder="Example: 10% off this week"
          value={offer}
          onChange={(e) => setOffer(e.target.value)}
        />
      </label>

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm">Tone</span>
          <select
            className={inputClass}
            value={tone}
            onChange={(e) => setTone(e.target.value)}
          >
            <option>Friendly</option>
            <option>Professional</option>
            <option>Exciting</option>
            <option>Simple</option>
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm">Language</span>
          <select
            className={inputClass}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option>Bangla</option>
            <option>English</option>
          </select>
        </label>
      </div>

      <button
        className="rounded-xl bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
        onClick={generate}
        disabled={loading || !product.trim()}
      >
        {loading ? "Writing..." : "Generate post"}
      </button>

      {error && <p className="text-red-600">{error}</p>}

      {result && (
        <div className="flex flex-col gap-2">
          <div className="whitespace-pre-wrap rounded-2xl bg-gray-200 p-4 text-black">
            {result}
          </div>
          <button
            className="self-start rounded-xl border border-gray-400 px-4 py-1 text-sm"
            onClick={copy}
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      )}

      <p className="text-center text-xs text-gray-400">
        Do not type private customer information. This is only a draft, so
        please check it before you post.
      </p>
    </main>
  );
}