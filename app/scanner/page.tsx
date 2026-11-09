"use client";

import { useEffect, useRef, useState } from "react";
import { loadShop } from "../shop-info";
import { useSynced } from "../../lib/useSynced";

type Scan = {
  title: string;
  category: string;
  features: string[];
  description: string;
  hashtags: string[];
};

type Product = Scan & {
  id: string;
  price: string;
  date: string;
  pending?: boolean;
};

const PROMPT =
  "Look at this product photo for a small shop. Return ONLY valid JSON with exactly these keys: " +
  "title (a short product name), category (one or two words), " +
  "features (an array of 3 to 6 short strings about things clearly visible in the photo), " +
  "description (2 to 3 sentences for a shop listing), " +
  "hashtags (an array of 4 to 6 hashtags without spaces). " +
  "Do not guess or invent a brand, model, size, specifications or price. " +
  "If the photo is unclear, say so in the description. Do not identify people.";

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
    .slice(0, 8);
}

function parseScan(text: string): Scan | null {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1));
    const title = typeof obj.title === "string" ? obj.title.trim() : "";
    const description =
      typeof obj.description === "string" ? obj.description.trim() : "";
    if (!title || !description) return null;
    const hashtags = asStrings(obj.hashtags).map(
      (h) => "#" + h.replace(/^#+/, "").replace(/\s+/g, "")
    );
    return {
      title,
      category: typeof obj.category === "string" ? obj.category.trim() : "",
      features: asStrings(obj.features),
      description,
      hashtags,
    };
  } catch {
    return null;
  }
}

function listingText(
  p: {
    title: string;
    description: string;
    features: string[];
    hashtags: string[];
    price: string;
  },
  phone: string
): string {
  const lines: string[] = [p.title, "", p.description];
  if (p.features.length > 0) {
    lines.push("", ...p.features.map((f) => "- " + f));
  }
  if (p.price.trim()) lines.push("", "Price: " + p.price.trim() + " Tk");
  if (phone.trim()) lines.push("Contact: " + phone.trim());
  if (p.hashtags.length > 0) lines.push("", p.hashtags.join(" "));
  return lines.join("\n");
}

export default function Scanner() {
  const { items: products, status, add, remove } = useSynced<Product>(
    "products",
    "jitu-products"
  );
  const [preview, setPreview] = useState("");
  const [language, setLanguage] = useState("Bangla");
  const [scan, setScan] = useState<Scan | null>(null);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [raw, setRaw] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [saved, setSaved] = useState(false);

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
    setSaved(false);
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
    setSaved(false);
    try {
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: preview.split(",")[1],
          prompt: PROMPT + "\nWrite all the values in " + language + ".",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        const parsed = parseScan(String(data.reply));
        if (parsed) {
          setScan(parsed);
          setTitle(parsed.title);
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

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setError("Could not copy. Please select the text and copy it.");
    }
  }

  function saveProduct() {
    if (!scan) return;
    add({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ...scan,
      title: title.trim() || scan.title,
      price: price.trim(),
      date: new Date().toISOString().slice(0, 10),
    });
    setSaved(true);
  }

  const current = scan
    ? listingText(
        {
          title: title.trim() || scan.title,
          description: scan.description,
          features: scan.features,
          hashtags: scan.hashtags,
          price,
        },
        phone
      )
    : "";

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-bold">Product Scanner</h1>
        <p className="text-sm text-gray-500">
          Take a photo of a product and get a ready listing.
        </p>
        <p className="text-xs text-gray-400">{status}</p>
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
          alt="Your product"
          className="max-h-80 w-full rounded-2xl object-contain"
        />
      )}

      <label className="flex flex-col gap-1">
        <span className="text-sm">Listing language</span>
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
        disabled={loading || !preview}
      >
        {loading ? "Scanning..." : "Scan product"}
      </button>

      {error && <p className="text-red-600">{error}</p>}

      {raw && (
        <div className="whitespace-pre-wrap rounded-2xl bg-gray-200 p-4 text-sm text-black">
          {raw}
        </div>
      )}

      {scan && (
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-300 p-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm">Product name (you can change it)</span>
            <input
              className={inputClass}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
          <div className="whitespace-pre-wrap rounded-2xl bg-gray-200 p-4 text-sm text-black">
            {current}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-xl border border-gray-400 px-4 py-1 text-sm"
              onClick={() => copy(current, "current")}
            >
              {copied === "current" ? "Copied!" : "Copy listing"}
            </button>
            <button
              className="bg-blue-600 px-4 py-1 text-sm"
              onClick={saveProduct}
              disabled={saved}
            >
              {saved ? "Saved!" : "Save product"}
            </button>
          </div>
          <p className="text-xs text-gray-400">
            AI can make mistakes. Please check the listing before you post it.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h2 className="font-bold">My products</h2>
        {products.length === 0 && (
          <p className="text-gray-400">No saved products yet.</p>
        )}
        {products.map((p) => (
          <div
            key={p.id}
            className="flex flex-col gap-2 rounded-2xl bg-gray-200 p-3 text-sm"
          >
            <div>
              <b>{p.title}</b>
              {p.price ? " | " + p.price + " Tk" : ""} | {p.date}
              <br />
              {p.category}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-xl border border-gray-400 px-3 py-1"
                onClick={() => copy(listingText(p, phone), p.id)}
              >
                {copied === p.id ? "Copied!" : "Copy listing"}
              </button>
              <button
                className="rounded-xl border border-gray-400 px-3 py-1"
                onClick={() => {
                  if (window.confirm("Delete this product?")) remove(p.id);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-gray-400">
        Photos go to Google to be read by AI. Do not photograph people, ID cards,
        bank cards or private customer information.
      </p>
    </main>
  );
}
