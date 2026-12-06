/**
 * Where menus come from. The nine world demo bars live in code (src/repo/demo.ts);
 * every other venue is read from Supabase when it is configured
 * (NEXT_PUBLIC_SUPABASE_URL and the public key).
 */
import type { Venue, VenueMenu } from "@/domain/types";
import { DEMO_MENUS, demoBySlug } from "./demo";
import { draftMenu, supabaseConfigured, supabaseMenu } from "./supabase";

/** a draft preview token from `?taslak=` (64 hex characters), or nothing */
export const draftParam = (v: string | string[] | undefined) => (typeof v === "string" && /^[0-9a-f]{64}$/.test(v) ? v : undefined);

/**
 * The menu guests see. With a draft preview token, an unpublished venue opens
 * too (`menu.draft` says so); once it is published the token changes nothing.
 */
export async function getVenueMenu(slug: string, draft?: string): Promise<VenueMenu | null> {
  const demo = demoBySlug(slug);
  if (demo) return demo;
  if (!supabaseConfigured()) return null;
  return (await supabaseMenu(slug)) ?? (draft ? draftMenu(slug, draft) : null);
}

export async function demoVenues(): Promise<Venue[]> {
  return DEMO_MENUS.map((m) => m.venue);
}
