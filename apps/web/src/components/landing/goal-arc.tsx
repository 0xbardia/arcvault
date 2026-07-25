"use client";

import { useEffect, useState } from "react";

/**
 * Goal arc — the ArcVault hero signature visual.
 *
 * A circular progress arc rendered as inline SVG. Communicates saving
 * progress at a glance without presenting fake live values. The percent is
 * passed as a prop and is always clearly illustrative (used on the landing
 * page with a fixed value, and on the dashboard with real contract data).
 *
 * Features:
 * - Animated fill on mount (stroke-dashoffset transition)
 * - Respects prefers-reduced-motion (no animation)
 * - No layout shift (fixed viewBox, responsive sizing)
 * - No external dependencies (pure SVG + CSS)
 * - Accessible label via aria-label
 */

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function GoalArc({
  percent,
  label = "Saving progress",
  size = "hero",
}: Readonly<{
  percent: number;
  label?: string;
  /** hero = landing; dashboard = denser workspace ring */
  size?: "hero" | "dashboard";
}>) {
  const safePercent = Math.min(100, Math.max(0, percent));
  const offset = CIRCUMFERENCE * (1 - safePercent / 100);

  // Animate from 0 to target on mount. Use state so the transition fires
  // after the initial render (SSR-safe).
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const currentOffset = animated ? offset : CIRCUMFERENCE;

  return (
    <div
      className={`goal-arc${size === "dashboard" ? " goal-arc--dashboard" : ""}`}
      role="img"
      aria-label={`${label}: ${safePercent}%`}
    >
      <svg
        className="goal-arc__svg"
        viewBox="0 0 120 120"
        style={
          {
            "--arc-circum": `${CIRCUMFERENCE}`,
            "--arc-offset": `${currentOffset}`,
          } as React.CSSProperties
        }
      >
        {/* Background track */}
        <circle className="goal-arc__track" cx="60" cy="60" r={RADIUS} />
        {/* Progress fill */}
        <circle
          className="goal-arc__fill"
          cx="60"
          cy="60"
          r={RADIUS}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="goal-arc__inner">
        <span className="goal-arc__percent numeric">{safePercent}%</span>
        <span className="goal-arc__label">{label}</span>
      </div>
    </div>
  );
}
