"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once the given element has entered the viewport, and stays true --
 * the same as ui/reveal.tsx, but with a plain IntersectionObserver because
 * it starts D3's own drawing and shouldn't depend on Framer Motion's timing.
 */
export function useInViewOnce<T extends Element>(ref: RefObject<T | null>) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "-10% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, inView]);

  return inView;
}
