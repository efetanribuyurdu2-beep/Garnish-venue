import { notFound } from "next/navigation";
import { WORLDS } from "@/core/data/worlds";
import { draftParam, getVenueMenu } from "@/repo";
import { demoForWorld, isDemoSlug } from "@/repo/demo";
import "./library";
import { readLang } from "./i18n";
import type { WorldId } from "@/core/types";

export type Search = Promise<Record<string, string | string[] | undefined>>;

/**
 * Shared by the guest pages: the venue, the language and the world.
 * `/v/demo?world=<id>` opens that world's own demo bar; on any other demo bar
 * `?world=` re-dresses the same menu in another world (to show a bar its menu
 * in every world). Real bars always wear their own world. `?taslak=<token>`
 * opens an unpublished bar through its draft preview link.
 */
export async function loadVenue(slug: string, search: Search) {
  const sp = await search;
  const asked = WORLDS.some((w) => w.id === sp.world) ? (sp.world as WorldId) : undefined;
  const menu = slug === "demo" && asked ? demoForWorld(asked) : await getVenueMenu(slug, draftParam(sp.taslak));
  if (!menu) notFound();
  const lang = readLang(sp.lang, menu.venue.languages);
  const preview = slug !== "demo" && isDemoSlug(slug) ? asked : undefined;
  const world = preview ?? menu.venue.world;
  // a draft preview link travels with every link on the page (drinks, Atelier, language)
  const keep: Record<string, string> = { ...(preview ? { world: preview } : {}), ...(menu.draft ? { taslak: menu.draft.token } : {}) };
  const query = "?" + new URLSearchParams({ ...keep, lang }).toString();
  // only a real, published bar counts its guests (src/lib/tally.ts): never a demo bar or a draft preview
  const track = !isDemoSlug(slug) && slug !== "demo" && !menu.draft;
  return { menu, lang, world, keep, query, track };
}

/** For generateMetadata: the menu a page shows (a draft too), and robots kept out of drafts. */
export async function metaMenu(slug: string, search: Search) {
  const menu = await getVenueMenu(slug, draftParam((await search).taslak));
  return { menu, robots: menu?.draft ? { index: false, follow: false } : undefined };
}
