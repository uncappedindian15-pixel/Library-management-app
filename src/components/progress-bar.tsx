"use client";

import { motion, useReducedMotion } from "framer-motion";

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`h-2.5 overflow-hidden rounded-full bg-surface-sunken ${className ?? ""}`}>
      <motion.div
        initial={{ width: reduce ? `${value}%` : 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
        className="h-full rounded-full bg-gradient-to-r from-accent to-accent-strong"
      />
    </div>
  );
}
