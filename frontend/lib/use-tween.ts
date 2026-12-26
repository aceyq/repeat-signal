"use client";

import { useEffect, useRef, useState } from "react";

/** Follows `target` over `ms`. Jumps when the reader has asked for less motion. */
export function useTween(target: number, ms = 900) {
  const [value, setValue] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    const from = now.current;
    if (from === target) return;
    const length = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(time) {
      const t = length ? Math.min(1, Math.max(0, (time - began) / length)) : 1;
      now.current = from + (target - from) * (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      setValue(now.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}
