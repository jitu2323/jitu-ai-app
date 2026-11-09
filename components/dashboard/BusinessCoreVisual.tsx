"use client";

import ModernFlowMark from "../brand/ModernFlowMark";
import type { PointerEvent } from "react";

export default function BusinessCoreVisual({ language = "en" }: { language?: "en" | "bn" }) {
  function tiltCore(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
    event.currentTarget.style.setProperty("--core-pointer-x", `${x.toFixed(2)}deg`);
    event.currentTarget.style.setProperty("--core-pointer-y", `${y.toFixed(2)}deg`);
  }

  function resetCore(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--core-pointer-x", "0deg");
    event.currentTarget.style.setProperty("--core-pointer-y", "0deg");
  }

  return (
    <div
      className="business-core-visual"
      role="img"
      aria-label={language === "bn" ? "JITU AI-এর ব্যবসায়িক বুদ্ধিমত্তার ভিজ্যুয়াল" : "JITU AI business intelligence visual"}
      onPointerMove={tiltCore}
      onPointerLeave={resetCore}
    >
      <div className="business-core-stage" aria-hidden="true">
        <div className="business-core-ring ring-a" />
        <div className="business-core-ring ring-b" />
        <div className="business-core-ring ring-c" />
        <div className="business-core-shell" />
        <div className="business-core-face"><ModernFlowMark size={72} title="JITU AI core" /></div>
        <span className="business-core-node node-a" />
        <span className="business-core-node node-b" />
        <span className="business-core-node node-c" />
      </div>
      <span className="business-core-label label-sales">{language === "bn" ? "বিক্রির বিশ্লেষণ" : "SALES INSIGHTS"}</span>
      <span className="business-core-label label-customer">{language === "bn" ? "কাস্টমার সেবা" : "CUSTOMER SUPPORT"}</span>
      <span className="business-core-label label-operations">{language === "bn" ? "দৈনন্দিন কাজ" : "OPERATIONS"}</span>
      <span className="business-core-status"><i /> {language === "bn" ? "বিজনেস ইন্টেলিজেন্স কোর" : "BUSINESS INTELLIGENCE CORE"}</span>
    </div>
  );
}
