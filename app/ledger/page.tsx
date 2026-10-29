"use client";

import { useEffect, useState } from "react";

type Kind = "credit" | "payment" | "expense";
type Entry = {
  id: string;
  kind: Kind;
  name: string;
  amount: number;
  note: string;
  date: string;
};

const KEY = "jitu-ledger";

const KIND_LABEL: Record<Kind, string> = {
  credit: "Sold on credit (baki)",
  payment: "Payment received (joma)",
  expense: "Expense (khoroch)",
};

function load(): Entry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(list: Entry[]): boolean {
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

export default function Ledger() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [kind, setKind] = useState<Kind>("credit");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    setEntries(load());
  }, []);

  function add() {
    const value = Number(amount);
    if (!value || value <= 0) {
      setError("Please enter an amount.");
      return;
    }
    if (kind !== "expense" && !name.trim()) {
      setError("Please enter the customer name.");
      return;
    }
    const entry: Entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      kind,
      name: name.trim(),
      amount: value,
      note: note.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...entries];
    if (!save(next)) {
      setError("Could not save in this browser.");
      return;
    }
    setEntries(next);
    setAmount("");
    setNote("");
    setError("");
  }

  function remove(id: string) {
    if (!window.confirm("Delete this entry?")) return;
    const next = entries.filter((e) => e.id !== id);
    save(next);
    setEntries(next);
  }

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setError("Could not copy. Please select the text and copy it.");
    }
  }

  const credit = entries
    .filter((e) => e.kind === "credit")
    .reduce((s, e) => s + e.amount, 0);
  const paid = entries
    .filter((e) => e.kind === "payment")
    .reduce((s, e) => s + e.amount, 0);
  const expense = entries
    .filter((e) => e.kind === "expense")
    .reduce((s, e) => s + e.amount, 0);

  const balances = new Map<string, { name: string; balance: number }>();
  for (const e of entries) {
    if (e.kind === "expense") continue;
    const key = e.name.toLowerCase();
    const cur = balances.get(key) ?? { name: e.name, balance: 0 };
    cur.balance += e.kind === "credit" ? e.amount : -e.amount;
    balances.set(key, cur);
  }
  const owing = Array.from(balances.values())
    .filter((b) => b.balance > 0)
    .sort((a, b) => b.balance - a.balance);

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-black";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-bold">Ledger</h1>
        <p className="text-sm text-gray-500">
          Keep track of credit, payments and expenses.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-gray-200 p-4">
          <p className="text-sm text-gray-500">Total due from customers</p>
          <p className="text-xl font-bold">{tk(credit - paid)}</p>
        </div>
        <div className="rounded-2xl bg-gray-200 p-4">
          <p className="text-sm text-gray-500">Total expenses</p>
          <p className="text-xl font-bold">{tk(expense)}</p>
        </div>
      </div>

      {owing.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="font-bold">Who owes you</h2>
          {owing.map((b) => {
            const text =
              "Assalamu alaikum " +
              b.name +
              ", your balance of " +
              tk(b.balance) +
              " is due at our shop. Please pay when you can. Thank you.";
            return (
              <div
                key={b.name}
                className="flex items-center justify-between gap-2 rounded-2xl bg-gray-200 p-3"
              >
                <span>
                  {b.name}: <b>{tk(b.balance)}</b>
                </span>
                <button
                  className="rounded-xl border border-gray-400 px-3 py-1 text-sm"
                  onClick={() => copy(text, b.name)}
                >
                  {copied === b.name ? "Copied!" : "Copy reminder"}
                </button>
              </div>
            );
          })}
          <p className="text-xs text-gray-400">
            Tip: paste the reminder in Fix &amp; Translate to turn it into Bangla.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-gray-300 p-4">
        <h2 className="font-bold">New entry</h2>
        <select
          className={inputClass}
          value={kind}
          onChange={(e) => setKind(e.target.value as Kind)}
        >
          <option value="credit">{KIND_LABEL.credit}</option>
          <option value="payment">{KIND_LABEL.payment}</option>
          <option value="expense">{KIND_LABEL.expense}</option>
        </select>
        {kind !== "expense" && (
          <input
            className={inputClass}
            placeholder="Customer name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          className={inputClass}
          placeholder="Amount (Tk)"
          inputMode="decimal"
          maxLength={12}
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
        />
        <input
          className={inputClass}
          placeholder="Note (optional)"
          maxLength={100}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button className="bg-blue-600 px-5 py-2" onClick={add}>
          Add
        </button>
        {error && <p className="text-red-600">{error}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="font-bold">All entries</h2>
        {entries.length === 0 && (
          <p className="text-gray-400">No entries yet.</p>
        )}
        {entries.map((e) => (
          <div
            key={e.id}
            className="flex items-center justify-between gap-2 rounded-2xl bg-gray-200 p-3 text-sm"
          >
            <span>
              <b>{KIND_LABEL[e.kind]}</b>
              {e.name ? " - " + e.name : ""}
              <br />
              {tk(e.amount)} | {e.date}
              {e.note ? " | " + e.note : ""}
            </span>
            <button
              className="rounded-xl border border-gray-400 px-3 py-1 text-sm"
              onClick={() => remove(e.id)}
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-gray-400">
        These notes are saved only in this browser on this device. They are not
        sent to the AI.
      </p>
    </main>
  );
}