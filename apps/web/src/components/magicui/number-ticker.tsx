"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface NumberTickerProps {
  value: number;
  className?: string;
  durationMs?: number;
}

/**
 * MagicUI-inspired animated number ticker
 */
export function NumberTicker({ value, className, durationMs = 700 }: NumberTickerProps) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    let frameId = 0;
    const start = performance.now();
    const from = Math.max(0, Math.floor(value * 0.7));

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, durationMs]);

  return (
    <span className={cn("tabular-nums tracking-tight", className)}>
      {display.toLocaleString("zh-TW")}
    </span>
  );
}
