"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSynced } from "../lib/useSynced";

type Language = "en" | "bn";
type RetailOrder = { id: string; total: number; status: string; createdAt: string };
type RetailProduct = { id: string; stock: number; reorder: number };
type RetailEntry = { id: string; status: string };
type RetailWorkspace = {
  id: string;
  businessName?: string;
  branch?: string;
  products?: RetailProduct[];
  orders?: RetailOrder[];
  entries?: RetailEntry[];
};

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
};

function dhakaDateKey(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", DATE_OPTIONS).format(date);
}

function formatTaka(value: number, language: Language) {
  return `৳${new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD", {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

export default function RetailDashboardSummary({ language }: { language: Language }) {
  const store = useSynced<RetailWorkspace>("retail_workspace", "jitu-retail-workspace");
  const [activeBusinessId, setActiveBusinessId] = useState("");
  const [todayKey, setTodayKey] = useState("");

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveBusinessId(window.localStorage.getItem("jitu-retail-active-business") ?? "");
    } catch {
      // The active business hint is optional; fall back to the first workspace.
    }
    setTodayKey(dhakaDateKey(new Date()));

    function refreshActiveBusiness(event: StorageEvent) {
      if (event.key === "jitu-retail-active-business") setActiveBusinessId(event.newValue ?? "");
    }

    window.addEventListener("storage", refreshActiveBusiness);
    return () => window.removeEventListener("storage", refreshActiveBusiness);
  }, []);

  const workspace = useMemo(
    () => store.items.find((item) => item.id === activeBusinessId) ?? store.items[0],
    [activeBusinessId, store.items]
  );

  const metrics = useMemo(() => {
    const orders = Array.isArray(workspace?.orders) ? workspace.orders : [];
    const products = Array.isArray(workspace?.products) ? workspace.products : [];
    const entries = Array.isArray(workspace?.entries) ? workspace.entries : [];
    const deliveredToday = orders.filter(
      (order) => order.status === "Delivered" && dhakaDateKey(order.createdAt) === todayKey
    );

    return {
      sales: deliveredToday.reduce((sum, order) => sum + (Number.isFinite(order.total) ? order.total : 0), 0),
      openOrders: orders.filter((order) => order.status !== "Delivered" && order.status !== "Cancelled").length,
      lowStock: products.filter(
        (product) => Number.isFinite(product.stock) && Number.isFinite(product.reorder) && product.stock <= product.reorder
      ).length,
      pendingReviews: entries.filter((entry) => entry.status === "Pending").length,
    };
  }, [todayKey, workspace]);

  const copy = language === "bn"
    ? {
        eyebrow: "রিটেইল ওয়ার্কস্পেস",
        title: "দোকানের আজকের চিত্র",
        description: "আপনার সক্রিয় ব্যবসার POS ও হিসাবের তথ্য",
        open: "রিটেইল খুলুন",
        loading: "রিটেইল তথ্য লোড হচ্ছে…",
        signIn: "আপনার সংরক্ষিত রিটেইল তথ্য দেখতে সাইন ইন করুন।",
        empty: "এখনও কোনো রিটেইল ওয়ার্কস্পেস নেই।",
        setup: "রিটেইল সেটআপ করুন",
        today: "আজকের বিক্রি",
        salesHint: "ঢাকা সময় অনুযায়ী",
        orders: "চলমান অর্ডার",
        stock: "কম স্টকের পণ্য",
        reviews: "পর্যালোচনার অপেক্ষায়",
        synced: "ক্লাউডে সিঙ্ক হয়েছে",
        offline: "অফলাইন · এই ডিভাইসের তথ্য",
        syncPending: "সিঙ্কের অপেক্ষায়",
        available: "রিটেইল সারসংক্ষেপ প্রস্তুত",
      }
    : {
        eyebrow: "RETAIL WORKSPACE",
        title: "Today in your store",
        description: "POS and bookkeeping activity for your active business",
        open: "Open Retail",
        loading: "Loading retail activity…",
        signIn: "Sign in to view your saved Retail workspace.",
        empty: "No Retail workspace has been set up yet.",
        setup: "Set up Retail",
        today: "Sales today",
        salesHint: "Recorded in Dhaka time",
        orders: "Open orders",
        stock: "Low stock products",
        reviews: "Awaiting review",
        synced: "Synced to cloud",
        offline: "Offline · device data",
        syncPending: "Sync pending",
        available: "Retail snapshot ready",
      };

  const loading = store.status.toLowerCase().includes("loading") || !todayKey;
  const signedOut = store.status.toLowerCase().includes("log in");
  const syncStatus = store.status.toLowerCase();
  const syncLabel = syncStatus.includes("offline")
    ? copy.offline
    : syncStatus.includes("waiting") || syncStatus.includes("saved on this device")
      ? copy.syncPending
      : copy.synced;
  const branch = workspace?.branch?.trim();
  const businessName = workspace?.businessName?.trim() || (language === "bn" ? "আমার ব্যবসা" : "My Business");

  return (
    <section className="dashboard-section retail-dashboard-section" aria-labelledby="retail-dashboard-title">
      <div className="dashboard-section-heading">
        <div>
          <span className="dashboard-eyebrow">{copy.eyebrow}</span>
          <h2 id="retail-dashboard-title">{copy.title}</h2>
          <p>{copy.description}</p>
        </div>
        <Link href="/retail" className="dashboard-text-link">{workspace ? copy.open : copy.setup}<span>↗</span></Link>
      </div>

      {loading ? (
        <div className="retail-dashboard-state" role="status" aria-live="polite">
          <span className="retail-dashboard-state-mark" aria-hidden="true">◌</span>{copy.loading}
        </div>
      ) : workspace ? (
        <div className="retail-dashboard-card">
          <div className="retail-dashboard-business">
            <span className="retail-dashboard-store-mark" aria-hidden="true">▦</span>
            <div className="retail-dashboard-business-copy">
              <strong>{businessName}</strong>
              {branch && <span>{branch}</span>}
            </div>
            <span className="retail-dashboard-sync">
              <span className="retail-dashboard-sync-dot" aria-hidden="true" />
              {syncLabel}
            </span>
          </div>
          <div className="retail-dashboard-metrics">
            <article className="retail-dashboard-metric retail-dashboard-metric-sales">
              <span>{copy.today}</span>
              <strong>{formatTaka(metrics.sales, language)}</strong>
              <small>{copy.salesHint}</small>
            </article>
            <article className="retail-dashboard-metric">
              <span>{copy.orders}</span>
              <strong>{new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD").format(metrics.openOrders)}</strong>
              <small>{language === "bn" ? "ডেলিভারি বাকি" : "Awaiting fulfilment"}</small>
            </article>
            <article className="retail-dashboard-metric">
              <span>{copy.stock}</span>
              <strong>{new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD").format(metrics.lowStock)}</strong>
              <small>{language === "bn" ? "রিস্টক সতর্কতার সমান বা নিচে" : "At or below reorder point"}</small>
            </article>
            <article className="retail-dashboard-metric">
              <span>{copy.reviews}</span>
              <strong>{new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD").format(metrics.pendingReviews)}</strong>
              <small>{language === "bn" ? "আর্থিক এন্ট্রি" : "Bookkeeping entries"}</small>
            </article>
          </div>
          <div className="retail-dashboard-footer">
            <span>{copy.available}</span>
            <Link href="/retail">{copy.open}<span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      ) : (
        <div className="retail-dashboard-state">
          <span className="retail-dashboard-state-mark" aria-hidden="true">▦</span>
          <span>{signedOut ? copy.signIn : copy.empty}</span>
          <Link href="/retail">{signedOut ? copy.open : copy.setup}<span aria-hidden="true">↗</span></Link>
        </div>
      )}
    </section>
  );
}
