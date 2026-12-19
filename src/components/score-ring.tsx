"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { getScoreColorHex, getScoreTextClass } from "@/lib/score-utils";

export function ScoreRing({
  score,
  size = 64,
  strokeWidth = 5,
  label,
  showLabel = false,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  showLabel?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - clamped / 100);
  const strokeColor = getScoreColorHex(clamped);

  const [displayValue, setDisplayValue] = useState(clamped);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(isReduced);
    if (isReduced) {
      setDisplayValue(clamped);
      return;
    }

    const start = performance.now();
    const duration = 800;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayValue(Math.round(clamped * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [clamped]);

  return (
    <div
      className="inline-flex flex-col items-center gap-1"
      aria-label={`ShopWise score ${clamped} out of 100`}
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-line"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={reduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: reduced ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <span
          className={`absolute font-display font-bold tabular-nums leading-none ${getScoreTextClass(clamped)}`}
          style={{ fontSize: Math.max(13, Math.round(size * 0.28)) }}
        >
          {displayValue}
        </span>
      </div>
      {showLabel && (
        <span className="text-[11px] font-medium text-muted-foreground leading-none whitespace-nowrap">
          {label ?? "ShopWise score"}
        </span>
      )}
    </div>
  );
}
