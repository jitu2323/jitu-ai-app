"use client";

import { useEffect, useState } from "react";
import { loadShop } from "../shop-info";

const TEMPLATES = [
  {
    label: "Price",
    text: "Tell the customer the price of the product. Use only the price given in Shop info.",
  },
  {
    label: "Delivery",
    text: "Explain the delivery time and how delivery works. Use only Shop info.",
  },
  {
    label: "Payment",
    text: "Explain the payment methods. Use only Shop info.",
  },
  {
    label: "Order confirmed",
    text: "Confirm the order and thank the customer. Ask them to send the delivery address and phone number in this chat.",
  },
  {
    label: "Out of stock",
    text: "Say sorry that the item is out of stock. Say we will tell them when it is back.",
  },
  {
    label: "After delivery",
    text: "Thank the customer after delivery and politely ask for their feedback.",
  },
];

export default function ReplyDrafter() {
  const [customerMessage, setCustomerMessage] = useState("");
  const [goal, setGoal] = useState("");
  const [shopInfo, setShopInfo] = useState("");
  const [tone, setTone] = useState("Polite");
  const [language, setLanguage] = useState("Bangla");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    loadShop().then((s) => {
      if (!active) return;
      const lines: string[] = [];
      if (s.name) lines.push("Shop name: " + s.name);
      if (s.sells) lines.push("We sell: " + s.sells);
      if (s.delivery) lines.push("Delivery and payment: " + s.delivery);
      if (s.phone) lines.push("Shop phone: " + s.phone);
      setShopInfo(lines.join("\n"));
    });
    return () => {
      active = false;
    };
  }, []);

  async function generate() {
    if ((!customerMessage.trim() && !goal.trim()) || loading) return;
    setLoading(true);
    setError("");
    setResult("");
    setCopied(false);

    const prompt = [
      "You write a reply to a customer for a small shop owner.",
      "Write the reply in " + language + ". Tone: " + tone + ".",
      "Use ONLY the facts in 'Shop info'. Do not invent prices, stock, delivery times or policies.",
      "If needed information is missing, put it in square brackets, like [price].",
      "Keep the reply short. Return only the reply text.",
      "",
      "What the reply should do:",
      goal.trim() || "(answer the customer message)",
      "",
      "Customer message:",
      customerMessage.trim() || "(none)",
      "",
      "Shop info:",
      shopInfo.trim() || "(none given)",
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
        <h1 className="text-3xl font-bold">Customer Reply Drafter</h1>
        <p className="text-sm text-gray-500">
          Get a reply draft. You check it and send it yourself.
        </p>
      </header>

      <div className="flex flex-col gap-2">
        <span className="text-sm">Quick templates</span>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.label}
              className="rounded-full border border-blue-600 px-3 py-1 text-sm text-blue-600"
              onClick={() => setGoal(t.text)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm">
          What should the reply do? (click a template, or write your own)
        </span>
        <input
          className={inputClass}
          maxLength={300}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Customer message (optional)</span>
        <textarea
          className={inputClass}
          rows={4}
          maxLength={600}
          placeholder="Paste the message here (remove names and phone numbers)"
          value={customerMessage}
          onChange={(e) => setCustomerMessage(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">
          Your shop facts. Add the price and stock of this product below.
        </span>
        <textarea
          className={inputClass}
          rows={6}
          maxLength={900}
          placeholder="Example: Phone X costs 25,000 taka. In stock."
          value={shopInfo}
          onChange={(e) => setShopInfo(e.target.value)}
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
            <option>Polite</option>
            <option>Friendly</option>
            <option>Professional</option>
            <option>Short and direct</option>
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
        aria-busy={loading}
        onClick={generate}
        disabled={loading || (!customerMessage.trim() && !goal.trim())}
      >
        {loading ? "Writing..." : "Draft reply"}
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
        Do not type private customer information, like names, phone numbers or
        addresses. This is only a draft, so please check it before you send it.
      </p>
    </main>
  );
}
