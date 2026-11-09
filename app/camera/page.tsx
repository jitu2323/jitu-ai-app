"use client";

import { useRef, useState } from "react";

const TASKS = [
  {
    label: "Describe for a post",
    text: "Describe this product in a short, attractive way for a Facebook post. Do not invent a price.",
  },
  {
    label: "Product listing",
    text: "Write a product listing with a short title, a description and the key features. Put [price] where the price goes.",
  },
  {
    label: "Read the text",
    text: "Read all the text in this photo and write it out clearly.",
  },
  {
    label: "What is this?",
    text: "Tell me what this is and what it is used for.",
  },
];

function resizeToJpeg(file: File, maxSide = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!ctx) {
        reject(new Error("Could not use the photo"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not open this photo"));
    };
    img.src = url;
  });
}

export default function Camera() {
  const [preview, setPreview] = useState("");
  const [prompt, setPrompt] = useState(TASKS[0].text);
  const [language, setLanguage] = useState("Bangla");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setResult("");
    try {
      setPreview(await resizeToJpeg(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open this photo");
    }
  }

  async function analyze() {
    if (!preview || !prompt.trim() || loading) return;
    setLoading(true);
    setError("");
    setResult("");
    setCopied(false);
    try {
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: preview.split(",")[1],
          prompt: prompt.trim() + "\nReply in " + language + ".",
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
        <h1 className="text-3xl font-bold">Camera</h1>
        <p className="text-sm text-gray-500">
          Show JITU AI a photo of your product and ask about it.
        </p>
      </header>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onPick}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />

      <div className="flex flex-wrap gap-3">
        <button
          className="bg-blue-600 flex-1 px-5 py-2"
          onClick={() => cameraRef.current?.click()}
        >
          Take photo
        </button>
        <button
          className="flex-1 rounded-xl border border-gray-400 px-5 py-2"
          onClick={() => galleryRef.current?.click()}
        >
          Choose from gallery
        </button>
      </div>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="Your photo"
          className="max-h-80 w-full rounded-2xl object-contain"
        />
      )}

      <div className="flex flex-wrap gap-2">
        {TASKS.map((t) => (
          <button
            key={t.label}
            className="rounded-full border border-blue-600 px-3 py-1 text-sm text-blue-600"
            onClick={() => setPrompt(t.text)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm">What should JITU AI do? (or write your own)</span>
        <textarea
          className={inputClass}
          rows={3}
          maxLength={500}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Reply language</span>
        <select
          className={inputClass}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option>Bangla</option>
          <option>English</option>
        </select>
      </label>

      <button
        className="rounded-xl bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
        aria-busy={loading}
        onClick={analyze}
        disabled={loading || !preview || !prompt.trim()}
      >
        {loading ? "Looking..." : "Ask about this photo"}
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
        Photos go to Google to be read by AI. Do not photograph people, ID
        cards, bank cards or private customer information. AI can make
        mistakes, so please check the result.
      </p>
    </main>
  );
}
