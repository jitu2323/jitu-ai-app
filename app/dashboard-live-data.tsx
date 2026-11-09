"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSynced } from "../lib/useSynced";

type OrderStatus = "New" | "Confirmed" | "Shipped" | "Delivered" | "Cancelled";
type Order = {
  id: string;
  name: string;
  items: string;
  total: number;
  status: OrderStatus;
  date: string;
};
type LedgerEntry = {
  id: string;
  kind: "credit" | "payment" | "expense";
  name: string;
  amount: number;
  note: string;
  date: string;
};
type Activity = {
  id: string;
  title: string;
  detail: string;
  date: string;
  tone: "blue" | "green" | "amber";
};

function money(value: number): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function localDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shortDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Date unavailable";
  return new Date(value + "T00:00:00").toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
  });
}

export default function DashboardLiveData() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    // Resolve the visitor-local date after hydration to keep static prerender deterministic.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(localDate());
  }, []);

  const ordersState = useSynced<Order>("orders", "jitu-orders");
  const ledgerState = useSynced<LedgerEntry>("ledger", "jitu-ledger");

  const loading =
    !today || ordersState.status === "Loading..." || ledgerState.status === "Loading...";
  const signedOut =
    ordersState.status.includes("log in") ||
    ledgerState.status.includes("log in");

  const stats = useMemo(() => {
    const validOrders = ordersState.items.filter(
      (order) => order.status !== "Cancelled"
    );
    const todayOrderValue = validOrders
      .filter((order) => order.date === today)
      .reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const activeOrders = ordersState.items.filter(
      (order) =>
        order.status === "New" ||
        order.status === "Confirmed" ||
        order.status === "Shipped"
    ).length;
    const customerDues = ledgerState.items.reduce((sum, entry) => {
      if (entry.kind === "credit") return sum + (Number(entry.amount) || 0);
      if (entry.kind === "payment") return sum - (Number(entry.amount) || 0);
      return sum;
    }, 0);
    const expenses = ledgerState.items
      .filter((entry) => entry.kind === "expense")
      .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);

    const activity: Activity[] = [
      ...ordersState.items.map((order) => ({
        id: "order-" + order.id,
        title: "Order · " + (order.name || "Customer"),
        detail: (order.items || "Order recorded") + " · " + money(Number(order.total) || 0),
        date: order.date || "",
        tone: "blue" as const,
      })),
      ...ledgerState.items.map((entry) => ({
        id: "ledger-" + entry.id,
        title:
          entry.kind === "credit"
            ? "Customer due · " + (entry.name || "Customer")
            : entry.kind === "payment"
              ? "Payment received · " + (entry.name || "Customer")
              : "Expense recorded",
        detail:
          (entry.note ? entry.note + " · " : "") +
          money(Number(entry.amount) || 0),
        date: entry.date || "",
        tone:
          entry.kind === "expense"
            ? ("amber" as const)
            : entry.kind === "payment"
              ? ("green" as const)
              : ("blue" as const),
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4);

    return { todayOrderValue, activeOrders, customerDues, expenses, activity };
  }, [ordersState.items, ledgerState.items, today]);

  const metrics = [
    {
      label: "Order value today",
      value: money(stats.todayOrderValue),
      note: "Non-cancelled orders created today",
      icon: "৳",
      tone: "blue",
    },
    {
      label: "Orders in progress",
      value: String(stats.activeOrders),
      note: "New, confirmed and shipped orders",
      icon: "□",
      tone: "violet",
    },
    {
      label: "Customer dues",
      value: money(stats.customerDues),
      note: "Baki minus payments received",
      icon: "↗",
      tone: "amber",
    },
    {
      label: "Recorded expenses",
      value: money(stats.expenses),
      note: "All expenses in your ledger",
      icon: "⌁",
      tone: "green",
    },
  ];

  return (
    <>
      <div className="dashboard-metric-grid" aria-busy={loading}>
        {metrics.map((metric) => (
          <article className="dashboard-metric-card" key={metric.label}>
            <div className="metric-card-top">
              <span className={`metric-icon metric-${metric.tone}`}>{metric.icon}</span>
              <span className="metric-period">LIVE DATA</span>
            </div>
            <p>{metric.label}</p>
            <strong className="metric-value">{loading ? <span className="dashboard-skeleton-value" aria-label="Loading business data" /> : signedOut ? "—" : metric.value}</strong>
            <small>{metric.note}</small>
          </article>
        ))}
      </div>
      <p className="dashboard-data-note" role={loading ? "status" : undefined}>
        <span>i</span>
        {signedOut
          ? "Log in to view your private business records."
          : loading
            ? "Updating your latest business records…"
            : "Figures are calculated from your saved Orders and Ledger records. Order value is not the same as confirmed cash revenue."}
      </p>

      <div className="dashboard-panel activity-panel dashboard-live-activity">
        <div className="dashboard-section-heading compact-heading">
          <div>
            <span className="dashboard-eyebrow">ACTIVITY</span>
            <h2>Recent updates</h2>
          </div>
          <span className="activity-live-label"><span /> ACCOUNT RECORDS</span>
        </div>
        {loading ? (
          <div className="activity-loading" role="status" aria-label="Loading recent activity">
            <span className="activity-loading-row"><i /><span><b /><small /></span><em /></span>
            <span className="activity-loading-row"><i /><span><b /><small /></span><em /></span>
            <span className="activity-loading-row"><i /><span><b /><small /></span><em /></span>
          </div>
        ) : signedOut ? (
          <div className="activity-empty">
            <span className="activity-empty-icon">⌑</span>
            <strong>Sign in to view your activity</strong>
            <p>Your orders and ledger entries are private to your account.</p>
            <Link href="/login">Go to login <span>↗</span></Link>
          </div>
        ) : stats.activity.length === 0 ? (
          <div className="activity-empty">
            <span className="activity-empty-icon">◷</span>
            <strong>No business activity yet</strong>
            <p>New orders and ledger entries will appear here automatically.</p>
            <Link href="/orders">Add your first order <span>↗</span></Link>
          </div>
        ) : (
          <div className="dashboard-activity-list">
            {stats.activity.map((item) => (
              <div className="dashboard-activity-item" key={item.id}>
                <span className={`activity-dot activity-dot-${item.tone}`} />
                <span className="dashboard-activity-copy">
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
                <time>{shortDate(item.date)}</time>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
