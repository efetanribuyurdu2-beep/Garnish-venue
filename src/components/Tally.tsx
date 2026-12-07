"use client";

import { useEffect } from "react";
import { startTally, tally } from "@/lib/tally";

/**
 * Mounted on a real bar's guest pages only (never a demo bar or a draft preview): counts this page,
 * anonymously, and lets the rest of the page count what the guest does (see src/lib/tally.ts).
 */
export function Tally({ slug, base, lang, page, view }: { slug: string; base: string; lang: string; page?: "menu" | "item" | "atelier"; view?: { item: string; zero?: boolean } }) {
  const item = view?.item;
  const zero = view?.zero;
  useEffect(() => {
    const stop = startTally(slug, base, lang);
    if (page) tally("open", { d: page });
    if (item) tally("view", { item, ...(zero ? { d: "zero" } : {}) });
    return stop;
  }, [slug, base, lang, page, item, zero]);
  return null;
}
