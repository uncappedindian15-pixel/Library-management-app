"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import * as React from "react";

export type CountFormat = "number" | "inr" | "percent";

function formatValue(n: number, format: CountFormat): string {
  if (format === "percent") return `${n}%`;
  if (format === "inr") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n / 100);
  }
  return `${n}`;
}

/** Animated number that counts up when scrolled into view. */
export function CountUp({
  value,
  format = "number",
  className,
}: {
  value: number;
  format?: CountFormat;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = React.useState(reduce ? value : 0);

  React.useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className={className}>
      {formatValue(display, format)}
    </span>
  );
}
