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

function money(value: number, language: "en" | "bn"): string {
  return new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function localDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function shortDate(value: string, language: "en" | "bn"): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return language === "bn" ? "তারিখ পাওয়া যায়নি" : "Date unavailable";
  return new Date(value + "T00:00:00").toLocaleDateString(language === "bn" ? "bn-BD" : "en-BD", {
    day: "numeric",
    month: "short",
  });
}

export default function DashboardLiveData({ language }: { language: "en" | "bn" }) {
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
        title: (language === "bn" ? "অর্ডার · " : "Order · ") + (order.name || (language === "bn" ? "কাস্টমার" : "Customer")),
        detail: (order.items || (language === "bn" ? "অর্ডার রেকর্ড করা হয়েছে" : "Order recorded")) + " · " + money(Number(order.total) || 0, language),
        date: order.date || "",
        tone: "blue" as const,
      })),
      ...ledgerState.items.map((entry) => ({
        id: "ledger-" + entry.id,
        title:
          entry.kind === "credit"
            ? (language === "bn" ? "কাস্টমারের বাকি · " : "Customer due · ") + (entry.name || (language === "bn" ? "কাস্টমার" : "Customer"))
            : entry.kind === "payment"
              ? (language === "bn" ? "পেমেন্ট পাওয়া গেছে · " : "Payment received · ") + (entry.name || (language === "bn" ? "কাস্টমার" : "Customer"))
              : language === "bn" ? "খরচ রেকর্ড হয়েছে" : "Expense recorded",
        detail:
          (entry.note ? entry.note + " · " : "") +
          money(Number(entry.amount) || 0, language),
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
  }, [ordersState.items, ledgerState.items, today, language]);

  const metrics = [
    {
      label: language === "bn" ? "আজকের অর্ডারের মূল্য" : "Order value today",
      value: money(stats.todayOrderValue, language),
      note: language === "bn" ? "আজ তৈরি হওয়া বাতিল নয় এমন অর্ডার" : "Non-cancelled orders created today",
      icon: "৳",
      tone: "blue",
    },
    {
      label: language === "bn" ? "চলমান অর্ডার" : "Orders in progress",
      value: String(stats.activeOrders),
      note: language === "bn" ? "নতুন, নিশ্চিত ও পাঠানো অর্ডার" : "New, confirmed and shipped orders",
      icon: "□",
      tone: "violet",
    },
    {
      label: language === "bn" ? "কাস্টমারের বাকি" : "Customer dues",
      value: money(stats.customerDues, language),
      note: language === "bn" ? "পাওনা থেকে প্রাপ্ত পেমেন্ট বাদ" : "Baki minus payments received",
      icon: "↗",
      tone: "amber",
    },
    {
      label: language === "bn" ? "রেকর্ড করা খরচ" : "Recorded expenses",
      value: money(stats.expenses, language),
      note: language === "bn" ? "লেজারে থাকা সব খরচ" : "All expenses in your ledger",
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
              <span className="metric-period">{language === "bn" ? "লাইভ তথ্য" : "LIVE DATA"}</span>
            </div>
            <p>{metric.label}</p>
            <strong className="metric-value">{loading ? <span className="dashboard-skeleton-value" aria-label={language === "bn" ? "ব্যবসার তথ্য লোড হচ্ছে" : "Loading business data"} /> : signedOut ? "—" : metric.value}</strong>
            <small>{metric.note}</small>
          </article>
        ))}
      </div>
      <p className="dashboard-data-note" role={loading ? "status" : undefined}>
        <span>i</span>
        {signedOut
          ? language === "bn" ? "নিজের ব্যবসার রেকর্ড দেখতে লগ ইন করুন।" : "Log in to view your private business records."
          : loading
            ? language === "bn" ? "সর্বশেষ ব্যবসার রেকর্ড আপডেট হচ্ছে…" : "Updating your latest business records…"
            : language === "bn" ? "সংখ্যাগুলো আপনার সংরক্ষিত অর্ডার ও লেজার থেকে হিসাব করা হয়েছে। অর্ডারের মূল্য নিশ্চিত নগদ আয়ের সমান নয়।" : "Figures are calculated from your saved Orders and Ledger records. Order value is not the same as confirmed cash revenue."}
      </p>

      <div className="dashboard-panel activity-panel dashboard-live-activity">
        <div className="dashboard-section-heading compact-heading">
          <div>
            <span className="dashboard-eyebrow">{language === "bn" ? "কার্যক্রম" : "ACTIVITY"}</span>
            <h2>{language === "bn" ? "সাম্প্রতিক আপডেট" : "Recent updates"}</h2>
          </div>
          <span className="activity-live-label"><span /> {language === "bn" ? "অ্যাকাউন্ট রেকর্ড" : "ACCOUNT RECORDS"}</span>
        </div>
        {loading ? (
          <div className="activity-loading" role="status" aria-label={language === "bn" ? "সাম্প্রতিক কার্যক্রম লোড হচ্ছে" : "Loading recent activity"}>
            <span className="activity-loading-row"><i /><span><b /><small /></span><em /></span>
            <span className="activity-loading-row"><i /><span><b /><small /></span><em /></span>
            <span className="activity-loading-row"><i /><span><b /><small /></span><em /></span>
          </div>
        ) : signedOut ? (
          <div className="activity-empty">
            <span className="activity-empty-icon">⌑</span>
            <strong>{language === "bn" ? "কার্যক্রম দেখতে সাইন ইন করুন" : "Sign in to view your activity"}</strong>
            <p>{language === "bn" ? "আপনার অর্ডার ও লেজার শুধু আপনার অ্যাকাউন্টে দেখা যায়।" : "Your orders and ledger entries are private to your account."}</p>
            <Link href="/login">{language === "bn" ? "লগ ইন করুন" : "Go to login"} <span>↗</span></Link>
          </div>
        ) : stats.activity.length === 0 ? (
          <div className="activity-empty">
            <span className="activity-empty-icon">◷</span>
            <strong>{language === "bn" ? "এখনও ব্যবসায়িক কার্যক্রম নেই" : "No business activity yet"}</strong>
            <p>{language === "bn" ? "নতুন অর্ডার ও লেজার এন্ট্রি এখানে দেখা যাবে।" : "New orders and ledger entries will appear here automatically."}</p>
            <Link href="/orders">{language === "bn" ? "প্রথম অর্ডার যোগ করুন" : "Add your first order"} <span>↗</span></Link>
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
                <time>{shortDate(item.date, language)}</time>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

