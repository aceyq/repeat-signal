"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { MOVED } from "@/lib/chapters";

/** Sends a shared link such as /#deal to the page that chapter moved to. */
export function OldLinks() {
  const router = useRouter();
  useEffect(() => {
    const go = () => {
      const id = window.location.hash.slice(1);
      if (MOVED.includes(id)) router.replace(`/research/recurrence#${id}`);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [router]);
  return null;
}
