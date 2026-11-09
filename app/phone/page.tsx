"use client";

import { useEffect, useRef, useState } from "react";
import { loadShop } from "../shop-info";

type PhoneScan = {
  brand: string;
  model: string;
  confidence: string;
  clues: string[];
  specs: string[];
  condition: string[];
  note: string;
};

function buildPrompt(hint: string): string {
  return (
    "This is a photo of a mobile phone. Return ONLY valid JSON with exactly these keys: " +
    "brand (string, empty if unknown), " +
    "model (your best guess, empty if you cannot tell), " +
    "confidence (one of high, medium, low), " +
    "clues (array of short strings: what in the photo led to your guess, such as logo, camera layout or shape), " +
    "specs (array of up to 8 short strings like Display: about 6.1 inch, only if you are fairly sure for this model, otherwise an empty array), " +
    "condition (array of short strings about the visible condition such as scratches, cracks, dents or dirt; write not clearly visible if you cannot tell), " +
    "note (one short sentence). " +
    "Do not invent a model, storage size, RAM, colour variant, IMEI, serial number or price. " +
    "If you are unsure, leave model empty and set confidence to low. " +
    "Specs come from general knowledge and may be wrong. " +
    (hint.trim()
      ? "The shop owner says the phone is: " + hint.trim() + ". Use this as a hint only. "
      : "") +
    "Write the text values in English."
  );
}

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

function asStrings(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}

function parseScan(text: string): PhoneScan | null {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1));
    const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    return {
      brand: str(obj.brand),
      model: str(obj.model),
      confidence: str(obj.confidence).toLowerCase() || "low",
      clues: asStrings(obj.clues),
      specs: asStrings(obj.specs),
      condition: asStrings(obj.condition),
      note: str(obj.note),
    };
  } catch {
    return null;
  }
}

function composeListing(s: PhoneScan, phone: string): string {
  const name = (s.brand + " " + s.model).trim() || "Mobile phone";
  const lines: string[] = [name];
  if (s.specs.length > 0) lines.push("", ...s.specs.map((x) => "- " + x));
  const cond = s.condition.filter((c) => !/not clearly visible/i.test(c));
  if (cond.length > 0) lines.push("", "Condition: " + cond.join(", "));
  if (phone.trim()) lines.push("", "Contact: " + phone.trim());
  return lines.join("\n");
}

export default function PhoneCheck() {
  const [preview, setPreview] = useState("");
  const [hint, setHint] = useState("");
  const [scan, setScan] = useState<PhoneScan | null>(null);
  const [listing, setListing] = useState("");
  const [price, setPrice] = useState("");
  const [raw, setRaw] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadShop().then((shop) => {
      if (active) setPhone(shop.phone);
    });
    return () => {
      active = false;
    };
  }, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setScan(null);
    setRaw("");
    try {
      setPreview(await resizeToJpeg(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open this photo");
    }
  }

  async function analyze() {
    if (!preview || loading) return;
    setLoading(true);
    setError("");
    setScan(null);
    setRaw("");
    setCopied(false);
    try {
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: preview.split(",")[1],
          prompt: buildPrompt(hint),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        const parsed = parseScan(String(data.reply));
        if (parsed) {
          setScan(parsed);
          setListing(composeListing(parsed, phone));
        } else {
          setRaw(String(data.reply));
          setError("The answer was not in the expected shape. Try again.");
        }
      }
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    const text = listing + (price.trim() ? "\nPrice: " + price.trim() + " Tk" : "");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Could not copy. Please select the text and copy it.");
    }
  }

  const query = scan
    ? ((scan.brand + " " + scan.model).trim() || hint.trim())
    : hint.trim();
  const googleUrl =
    "https://www.google.com/search?q=" + encodeURIComponent(query + " specs");
  const gsmUrl =
    "https://www.gsmarena.com/results.php3?sQuickSearch=yes&sName=" +
    encodeURIComponent(query);

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-bold">Phone Check</h1>
        <p className="text-sm text-gray-500">
          Take a photo of a phone. JITU AI guesses the model and notes its condition.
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
          alt="Your phone"
          className="max-h-80 w-full rounded-2xl object-contain"
        />
      )}

      <label className="flex flex-col gap-1">
        <span className="text-sm">Model, if you already know it (optional)</span>
        <input
          className={inputClass}
          maxLength={80}
          placeholder="Example: Samsung Galaxy A15"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
        />
      </label>

      <button
        className="rounded-xl bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
        aria-busy={loading}
        onClick={analyze}
        disabled={loading || !preview}
      >
        {loading ? "Checking..." : "Check this phone"}
      </button>

      {error && <p className="text-red-600">{error}</p>}

      {raw && (
        <div className="whitespace-pre-wrap rounded-2xl bg-gray-200 p-4 text-sm text-black">
          {raw}
        </div>
      )}

      {scan && (
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-300 p-4">
          <div>
            <p className="text-sm text-gray-500">AI guess</p>
            <p className="text-xl font-bold">
              {(scan.brand + " " + scan.model).trim() || "Could not tell the model"}
            </p>
            <p className="text-sm text-gray-500">Confidence: {scan.confidence}</p>
          </div>

          {scan.clues.length > 0 && (
            <div className="text-sm">
              <b>What it looked at:</b> {scan.clues.join(", ")}
            </div>
          )}

          {scan.specs.length > 0 && (
            <div className="text-sm">
              <b>Specs (from AI memory, may be wrong):</b>
              <ul className="list-disc pl-5">
                {scan.specs.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {scan.condition.length > 0 && (
            <div className="text-sm">
              <b>Visible condition:</b> {scan.condition.join(", ")}
            </div>
          )}

          {scan.note && <p className="text-sm text-gray-500">{scan.note}</p>}

          <p className="text-sm text-red-600">
            Always check the model and specs before you sell. Use the buttons below.
          </p>

          <div className="flex flex-wrap gap-2">
            <a
              className="rounded-xl border border-gray-400 px-4 py-1 text-sm"
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Check specs on Google
            </a>
            <a
              className="rounded-xl border border-gray-400 px-4 py-1 text-sm"
              href={gsmUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              GSMArena
            </a>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-sm">Listing text (edit it before you copy)</span>
            <textarea
              className={inputClass}
              rows={8}
              maxLength={1500}
              value={listing}
              onChange={(e) => setListing(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Price in Tk (you decide it)</span>
            <input
              className={inputClass}
              inputMode="decimal"
              maxLength={12}
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))}
            />
          </label>
          <button
            className="self-start rounded-xl border border-gray-400 px-4 py-1 text-sm"
            onClick={copy}
          >
            {copied ? "Copied!" : "Copy listing"}
          </button>
        </div>
      )}

      <p className="text-center text-xs text-gray-400">
        Photos go to Google to be read by AI. Do not photograph IMEI numbers, ID
        cards, bank cards, people or private customer information.
      </p>
    </main>
  );
}
