"use client";

import { useEffect, useState } from "react";
import { emptyShop, loadShop, saveShop, type ShopInfo } from "../shop-info";

export default function MyShop() {
  const [shop, setShop] = useState<ShopInfo>(emptyShop);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setShop(loadShop());
  }, []);

  function update(field: keyof ShopInfo, value: string) {
    setShop({ ...shop, [field]: value });
    setSaved(false);
  }

  function save() {
    if (saveShop(shop)) {
      setSaved(true);
      setError("");
    } else {
      setError("Could not save in this browser.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-bold">My Shop</h1>
        <p className="text-sm text-gray-500">
          Save your shop details once. They stay in this browser only.
        </p>
      </header>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Shop name</span>
        <input
          className={inputClass}
          maxLength={100}
          value={shop.name}
          onChange={(e) => update("name", e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">What do you sell?</span>
        <input
          className={inputClass}
          maxLength={300}
          placeholder="Example: smartphones and phone covers"
          value={shop.sells}
          onChange={(e) => update("sells", e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Shop phone number (for posts)</span>
        <input
          className={inputClass}
          maxLength={30}
          value={shop.phone}
          onChange={(e) => update("phone", e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Delivery and payment rules</span>
        <textarea
          className={inputClass}
          rows={3}
          maxLength={400}
          placeholder="Example: Dhaka delivery 1 day. Pay by bKash, Nagad or cash on delivery."
          value={shop.delivery}
          onChange={(e) => update("delivery", e.target.value)}
        />
      </label>

      <button
        className="rounded-xl bg-blue-600 px-5 py-2 text-white"
        onClick={save}
      >
        Save
      </button>

      {saved && <p className="text-green-600">Saved!</p>}
      {error && <p className="text-red-600">{error}</p>}

      <p className="text-center text-xs text-gray-400">
        Do not type private customer information here.
      </p>
    </main>
  );
}