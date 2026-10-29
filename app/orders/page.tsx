"use client";

import { useEffect, useState } from "react";

type Status = "New" | "Confirmed" | "Shipped" | "Delivered" | "Cancelled";
type Order = {
  id: string;
  name: string;
  phone: string;
  items: string;
  total: number;
  address: string;
  status: Status;
  date: string;
};

const KEY = "jitu-orders";
const STATUSES: Status[] = ["New", "Confirmed", "Shipped", "Delivered", "Cancelled"];

function load(): Order[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(list: Order[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function tk(n: number): string {
  return Math.round(n).toLocaleString("en-US") + " Tk";
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [items, setItems] = useState("");
  const [total, setTotal] = useState("");
  const [address, setAddress] = useState("");
  const [filter, setFilter] = useState<"All" | Status>("All");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    setOrders(load());
  }, []);

  function add() {
    if (!name.trim() || !items.trim()) {
      setError("Please enter the customer name and the items.");
      return;
    }
    const order: Order = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name.trim(),
      phone: phone.trim(),
      items: items.trim(),
      total: Number(total) || 0,
      address: address.trim(),
      status: "New",
      date: new Date().toISOString().slice(0, 10),
    };
    const next = [order, ...orders];
    if (!save(next)) {
      setError("Could not save in this browser.");
      return;
    }
    setOrders(next);
    setName("");
    setPhone("");
    setItems("");
    setTotal("");
    setAddress("");
    setError("");
  }

  function setStatus(id: string, status: Status) {
    const next = orders.map((o) => (o.id === id ? { ...o, status } : o));
    save(next);
    setOrders(next);
  }

  function remove(id: string) {
    if (!window.confirm("Delete this order?")) return;
    const next = orders.filter((o) => o.id !== id);
    save(next);
    setOrders(next);
  }

  async function copy(o: Order) {
    const text =
      "Order for " +
      o.name +
      "\nItems: " +
      o.items +
      "\nTotal: " +
      tk(o.total) +
      (o.address ? "\nAddress: " + o.address : "") +
      (o.phone ? "\nPhone: " + o.phone : "");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(o.id);
    } catch {
      setError("Could not copy. Please select the text and copy it.");
    }
  }

  const shown = filter === "All" ? orders : orders.filter((o) => o.status === filter);
  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-sm text-gray-500">
          Keep your customer orders in one list.
        </p>
      </header>

      <div className="flex flex-col gap-3 rounded-2xl border border-gray-300 p-4">
        <h2 className="font-bold">New order</h2>
        <input
          className={inputClass}
          placeholder="Customer name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className={inputClass}
          placeholder="Phone (optional)"
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          className={inputClass}
          placeholder="Items (example: Phone X, red cover)"
          maxLength={200}
          value={items}
          onChange={(e) => setItems(e.target.value)}
        />
        <input
          className={inputClass}
          placeholder="Total price (Tk)"
          inputMode="decimal"
          maxLength={12}
          value={total}
          onChange={(e) => setTotal(e.target.value.replace(/[^0-9.]/g, ""))}
        />
        <input
          className={inputClass}
          placeholder="Delivery address (optional)"
          maxLength={200}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        <button className="bg-blue-600 px-5 py-2" onClick={add}>
          Add order
        </button>
        {error && <p className="text-red-600">{error}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {(["All", ...STATUSES] as ("All" | Status)[]).map((s) => {
          const count =
            s === "All" ? orders.length : orders.filter((o) => o.status === s).length;
          return (
            <button
              key={s}
              className={
                filter === s
                  ? "bg-blue-600 rounded-full px-3 py-1 text-sm"
                  : "rounded-full border border-blue-600 px-3 py-1 text-sm text-blue-600"
              }
              onClick={() => setFilter(s)}
            >
              {s} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        {shown.length === 0 && <p className="text-gray-400">No orders here.</p>}
        {shown.map((o) => (
          <div key={o.id} className="flex flex-col gap-2 rounded-2xl bg-gray-200 p-3 text-sm">
            <div>
              <b>{o.name}</b> | {o.date}
              <br />
              {o.items}
              <br />
              {tk(o.total)}
              {o.address ? " | " + o.address : ""}
              {o.phone ? " | " + o.phone : ""}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="rounded-xl border border-gray-300 bg-white px-3 py-1 text-black"
                value={o.status}
                onChange={(e) => setStatus(o.id, e.target.value as Status)}
              >
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button
                className="rounded-xl border border-gray-400 px-3 py-1"
                onClick={() => copy(o)}
              >
                {copied === o.id ? "Copied!" : "Copy summary"}
              </button>
              <button
                className="rounded-xl border border-gray-400 px-3 py-1"
                onClick={() => remove(o.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-gray-400">
        Orders are saved only in this browser on this device. They are not sent
        to the AI.
      </p>
    </main>
  );
}