"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Claim } from "@/lib/oversight";

/** One tile per planted error. */
export function ScoreGrid({ planted }: { planted: Claim[] }) {
  const reduced = useReducedMotion();
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {planted.map((claim, i) => {
        const missed = claim.verdict === "pass";
        const color = missed ? "var(--block)" : claim.verdict === "human" ? "var(--ask)" : "var(--pass)";
        return (
          <motion.li
            key={claim.id}
            initial={reduced ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: reduced ? 0 : i * 0.09, ease: "easeOut" }}
            className={`border p-4 ${missed ? "border-dashed" : ""}`}
            style={{ borderColor: color }}
          >
            <p className="text-[0.98rem] font-medium leading-snug">{claim.kind}</p>
            <p className="mt-1 text-[0.98rem]" style={{ color }}>
              {missed ? "Missed" : claim.verdict === "human" ? "Sent to a person" : "Blocked"}
            </p>
          </motion.li>
        );
      })}
    </ul>
  );
}
