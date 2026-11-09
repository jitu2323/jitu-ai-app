"use client";

import type { CSSProperties } from "react";

type ModernFlowMarkProps = { size?: number; className?: string; title?: string };

export default function ModernFlowMark({ size = 36, className = "", title = "JITU AI" }: ModernFlowMarkProps) {
  const style: CSSProperties = { width: size, height: size };
  return (
    <span className={"flow-brand-mark " + className} style={style}>
      <svg viewBox="0 0 48 48" fill="none" role="img" aria-label={title}>
        <path d="M8 26.5C8 17.4 14.6 10 23 10c5.2 0 8.7 2.6 11.4 6.2 2.2 2.9 4.1 6.1 6.6 8.2-2.7 7.6-8.7 13.6-16.7 13.6C15 38 8 33.3 8 26.5Z" />
        <path d="M8.5 25.5c4.2-1.1 7.3-4.1 9.8-7.4 2.7-3.6 5.3-6.7 9.7-6.7 5.5 0 10.8 5.4 10.8 11.5 0 7.2-5.8 13.1-13 13.1-5.4 0-9.5-3.6-12.4-7.2" />
      </svg>
    </span>
  );
}
