/**
 * The compliance layer's pure side (supabase/migrations/0007_compliance.sql).
 *  - contentText(): what a line's confirmation covers. The database hashes the same text
 *    (item_content), and drops a confirmation when it changes; the panel uses it to warn first.
 *  - shownOf(): what the panel records next to a confirmation (name, ingredients, allergens, the 0% version's).
 *  - the printed list's changes since it was last printed, counted and worded for the panel.
 */
import type { MenuLang } from "@/core/types";
import type { MenuItem } from "@/domain/types";
import { GARNISHES } from "@/core/data/cocktails";
import { ingredientById } from "@/core/data/ingredients";
import { factsOf, itemFacts, zeroRecipe } from "./facts";

type ContentOf = Partial<Pick<MenuItem, "kind" | "recipe" | "description" | "details" | "zeroPrice" | "extraAllergens">>;

const sorted = (xs: (string | undefined)[]) =>
  [...new Set(xs.filter((x): x is string => typeof x === "string"))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join(",");
/** concat_ws: skips null, keeps empty text */
const joinWs = (sep: string, xs: (string | undefined | null)[]) => xs.filter((x) => x !== undefined && x !== null).join(sep);

/**
 * Cocktails: the recipe's bottles (not the measures), the garnish, whether a 0% version is offered.
 * Everything else: the description and origin (they are its ingredients on the menu). All: declared allergens.
 * Mirrors public.item_content() before its md5 (tests/e2e/compliance-db.mjs compares the two).
 */
export function contentText(i: ContentOf): string {
  const kind = i.kind ?? "cocktail";
  const cocktail = kind === "cocktail";
  return [
    kind,
    cocktail ? sorted((i.recipe?.parts ?? []).map((p) => p.id)) : joinWs("/", [i.description?.tr, i.description?.en]),
    cocktail ? (i.recipe?.garnish ?? "") : joinWs("/", [i.details?.origin?.tr, i.details?.origin?.en]),
    cocktail && i.zeroPrice !== undefined && i.zeroPrice !== null ? "0%" : "",
    sorted(i.extraAllergens ?? []),
  ].join("|");
}

/** would saving `next` drop the confirmation `saved` has? */
export const changesContent = (saved: ContentOf, next: ContentOf) => contentText(saved) !== contentText(next);

export interface Shown {
  name: string;
  inside: string;
  garnish?: string;
  allergens: string[];
  zero?: { inside: string; allergens: string[] };
}

/** What the bar confirms for a line, in Turkish, as the guest menu and the printed list show it. */
export function shownOf(it: MenuItem): Shown {
  const f = itemFacts(it);
  const names = (parts: { id: string; ml: number }[]) =>
    parts
      .filter((p) => p.ml > 0)
      .map((p) => ingredientById(p.id)?.name.tr ?? p.id)
      .join(", ");
  if (f.simple || !it.recipe)
    return { name: it.name.tr, inside: [it.description.tr, it.details?.origin?.tr].filter(Boolean).join(" · "), allergens: f.allergens };
  const zr = it.zeroPrice !== undefined && !f.zero ? zeroRecipe(it.recipe) : undefined;
  const g = it.recipe.garnish && it.recipe.garnish !== "none" ? GARNISHES[it.recipe.garnish]?.tr : undefined;
  return {
    name: it.name.tr,
    inside: names(it.recipe.parts),
    ...(g ? { garnish: g } : {}),
    allergens: f.allergens,
    ...(zr ? { zero: { inside: names(zr.parts), allergens: factsOf(zr, it.extraAllergens).allergens } } : {}),
  };
}

// ───────────── the printed list
export type ChangeKind = "price" | "zero" | "new" | "content" | "name" | "gone";
export interface PrintChange {
  item: string;
  name: { tr: string; en: string } | null;
  kind: ChangeKind;
  from: number | null;
  to: number | null;
}
export interface PrintStatus {
  last: { at: string; by: string | null; lang: MenuLang; paper: "world" | "light" | "elsewhere" } | null;
  changes: PrintChange[];
}

/** what makes the list at the door wrong (a line gone from the menu is only noted: nobody is charged for it) */
export const STALE: ChangeKind[] = ["price", "zero", "new", "content", "name"];
export const isStale = (s: PrintStatus) => s.changes.some((c) => STALE.includes(c.kind));

/** headings for each kind of change, most serious first */
export const CHANGE_LABEL: Record<ChangeKind, string> = {
  new: "Listede olmayan",
  price: "Fiyatı değişen",
  zero: "Alkolsüz fiyatı değişen",
  content: "İçeriği ya da alerjeni değişen",
  name: "Adı değişen",
  gone: "Listede olup artık menüde olmayan",
};
export const CHANGE_ORDER: ChangeKind[] = ["new", "price", "zero", "content", "name", "gone"];

const COUNT_WORD: Record<ChangeKind, (n: number) => string> = {
  new: (n) => `${n} satır listede yok`,
  price: (n) => `${n} fiyat değişti`,
  zero: (n) => `${n} alkolsüz fiyatı değişti`,
  content: (n) => `${n} satırın içeriği değişti`,
  name: (n) => `${n} ad değişti`,
  gone: (n) => `${n} satır artık menüde yok`,
};

/** "3 fiyat değişti, 1 satır listede yok" (only what makes the list wrong) */
export function staleSummary(s: PrintStatus): string {
  const parts = CHANGE_ORDER.filter((k) => STALE.includes(k))
    .map((k) => [k, new Set(s.changes.filter((c) => c.kind === k).map((c) => c.item)).size] as const)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => COUNT_WORD[k](n));
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} ve ${parts[parts.length - 1]}` : (parts[0] ?? "");
}
