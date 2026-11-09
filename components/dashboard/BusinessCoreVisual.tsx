"use client";

import ModernFlowMark from "../brand/ModernFlowMark";

export default function BusinessCoreVisual() {
  return (
    <div className="business-core-visual" aria-label="JITU AI business intelligence core visual">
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
      <span className="business-core-label label-sales">SALES INSIGHTS</span>
      <span className="business-core-label label-customer">CUSTOMER SUPPORT</span>
      <span className="business-core-label label-operations">OPERATIONS</span>
      <span className="business-core-status"><i /> BUSINESS INTELLIGENCE CORE</span>
    </div>
  );
}
