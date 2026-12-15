/**
 * Cost and margin (0008_costs.sql), pure: what a line costs to pour, its pour cost
 * (maliyet oranı) on the price without VAT, its gross profit, and the price that would
 * bring it back to the bar's target. Amounts are kuruş; rates are percents.
 *
 * Cocktails: every part's ml × the bottle's price per ml (a handful of herbs: a price per
 * use), plus the bar's fixed extra per cocktail (garnish, ice, straw). The 0% version is
 * costed on its own stand-ins. Wine, beer, food…: the cost of a serving the bar enters.
 */
import type { MenuItem } from "@/domain/types";
import { ingredientById } from "@/core/data/ingredients";
import { isAtelierLine } from "./atelier";
import { itemFacts, zeroRecipe } from "./facts";
import type { IngredientCategory, Part } from "@/core/types";

export interface CostSettings {
  vatAlcohol: number; // % on alcoholic drinks
  vatOther: number; // % on food and alcohol-free drinks
  target: number; // % pour cost the bar aims for
  extra: number; // kuruş added to every cocktail
}
/** Turkish defaults (restaurant service: 10% for food and soft drinks, 20% for alcohol); the bar's accountant confirms. */
export const DEFAULT_SETTINGS: CostSettings = { vatAlcohol: 20, vatOther: 10, target: 22, extra: 0 };

export interface IngredientCost {
  id: string;
  unitMl?: number;
  unitPrice?: number;
  usePrice?: number;
  updatedAt?: string;
}
export interface ItemCost {
  itemId: string;
  cost?: number;
  altCost?: number;
  updatedAt?: string;
}

/** a bottle's usual size by kind of ingredient, offered before the bar types its own */
const UNIT: Record<IngredientCategory, number> = { spirit: 700, liqueur: 700, wine: 750, citrus: 1000, syrup: 1000, mixer: 1000, bitters: 200, other: 1000 };
const UNIT_BY_ID: Record<string, number> = { "egg-white": 30, soda: 200, tonic: 200, "ginger-beer": 200, "ginger-ale": 200, cola: 330, prosecco: 750, champagne: 750, cava: 750 };
export const defaultUnit = (id: string) => UNIT_BY_ID[id] ?? UNIT[ingredientById(id)?.category ?? "other"] ?? 1000;
/** how a unit reads: "1 yumurta" for egg white, else ml */
export const unitHint = (id: string) => (id === "egg-white" ? "1 yumurta ≈ 30 ml" : undefined);

export interface PartCost {
  id: string;
  ml: number;
  cost: number | null; // null: the bar has not priced it
}
export interface RecipeCost {
  cost: number; // what is known, with the extra
  complete: boolean;
  missing: string[]; // ingredient ids without a price
  parts: PartCost[];
}

/** what a recipe costs to pour; parts without a price are left out and named */
export function recipeCost(parts: Part[], costs: Map<string, IngredientCost>, extra = 0): RecipeCost {
  const out: PartCost[] = parts.map((p) => {
    const c = costs.get(p.id);
    if (p.ml > 0) return { id: p.id, ml: p.ml, cost: c?.unitMl && c.unitPrice !== undefined ? (p.ml * c.unitPrice) / c.unitMl : null };
    return { id: p.id, ml: 0, cost: c?.usePrice !== undefined ? c.usePrice : null };
  });
  const missing = [...new Set(out.filter((p) => p.cost === null).map((p) => p.id))];
  return { cost: Math.round(out.reduce((s, p) => s + (p.cost ?? 0), 0) + extra), complete: missing.length === 0, missing, parts: out };
}

export interface Margin {
  net: number; // the price without VAT
  pour: number; // cost ÷ net, percent
  profit: number; // net − cost
}
export function margin(price: number, cost: number, vat: number): Margin {
  const net = price / (1 + vat / 100);
  return { net: Math.round(net), pour: net > 0 ? (cost / net) * 100 : Infinity, profit: Math.round(net - cost) };
}

/** the price (with VAT) that brings the pour cost to the target, rounded up to `step` kuruş (₺10 by default) */
export function suggestPrice(cost: number, target: number, vat: number, step = 1000) {
  if (cost <= 0 || target <= 0) return 0;
  return Math.ceil(((cost / (target / 100)) * (1 + vat / 100)) / step) * step;
}

export type Health = "good" | "watch" | "high" | "unknown";
/** at or under the target · up to 5 points over · more */
export const health = (pour: number | null, target: number): Health => (pour === null || !Number.isFinite(pour) ? "unknown" : pour <= target ? "good" : pour <= target + 5 ? "watch" : "high");

export interface MarginRow {
  key: string;
  item: MenuItem;
  version: "original" | "zero" | "alt";
  price: number;
  vat: number;
  recipe: boolean; // costed from a recipe (else: the bar's own cost per serving)
  cost: number | null; // null: nothing known
  complete: boolean;
  missing: string[];
  pour: number | null;
  profit: number | null;
  suggestion: number | null; // only when over the target and the cost is complete
}

/**
 * One row per price on the menu: a cocktail and its 0% version, a line and its second size.
 * The guest Atelier's line is left out: its recipe is the guest's.
 */
export function marginRows(items: MenuItem[], costs: Map<string, IngredientCost>, itemCosts: Map<string, ItemCost>, s: CostSettings): MarginRow[] {
  const rows: MarginRow[] = [];
  const row = (item: MenuItem, version: MarginRow["version"], price: number, vat: number, recipe: boolean, cost: number | null, complete: boolean, missing: string[]) => {
    const m = cost !== null && price > 0 ? margin(price, cost, vat) : null;
    const over = m !== null && complete && m.pour > s.target;
    rows.push({
      key: `${item.id}:${version}`,
      item,
      version,
      price,
      vat,
      recipe,
      cost,
      complete,
      missing,
      pour: m ? m.pour : null,
      profit: m ? m.profit : null,
      suggestion: over && cost !== null ? suggestPrice(cost, s.target, vat) : null,
    });
  };
  for (const it of items) {
    if (isAtelierLine(it)) continue;
    const f = itemFacts(it);
    if ((it.kind ?? "cocktail") === "cocktail" && it.recipe) {
      const o = recipeCost(it.recipe.parts, costs, s.extra);
      const known = o.parts.some((p) => p.cost !== null);
      row(it, "original", it.price, f.zero ? s.vatOther : s.vatAlcohol, true, known ? o.cost : null, o.complete, o.missing);
      if (it.zeroPrice !== undefined && !f.zero) {
        const z = recipeCost(zeroRecipe(it.recipe).parts, costs, s.extra);
        row(it, "zero", it.zeroPrice, s.vatOther, true, z.parts.some((p) => p.cost !== null) ? z.cost : null, z.complete, z.missing);
      }
      continue;
    }
    const c = itemCosts.get(it.id);
    const vat = it.kind === "food" || it.kind === "other" || f.zero ? s.vatOther : s.vatAlcohol;
    row(it, "original", it.price, vat, false, c?.cost ?? null, c?.cost !== undefined, []);
    if (it.details?.alt) row(it, "alt", it.details.alt.price, vat, false, c?.altCost ?? null, c?.altCost !== undefined, []);
  }
  return rows;
}

export interface ShelfUse {
  id: string;
  drinks: string[]; // item ids
  byMl: boolean; // some recipe pours it by the ml
  byUse: boolean; // some recipe takes it by the handful
}
/** the bottles the menu pours, the 0% versions' stand-ins included, most used first */
export function shelfUse(items: MenuItem[]): ShelfUse[] {
  const m = new Map<string, ShelfUse>();
  const add = (p: Part, item: string) => {
    const u = m.get(p.id) ?? { id: p.id, drinks: [], byMl: false, byUse: false };
    if (!u.drinks.includes(item)) u.drinks.push(item);
    if (p.ml > 0) u.byMl = true;
    else u.byUse = true;
    m.set(p.id, u);
  };
  for (const it of items) {
    if (!it.recipe || (it.kind ?? "cocktail") !== "cocktail" || isAtelierLine(it)) continue;
    for (const p of it.recipe.parts) add(p, it.id);
    if (it.zeroPrice !== undefined && !itemFacts(it).zero) for (const p of zeroRecipe(it.recipe).parts) add(p, it.id);
  }
  return [...m.values()].sort((a, b) => b.drinks.length - a.drinks.length || a.id.localeCompare(b.id));
}

/** the average pour cost of the rows whose cost is complete (each price counts once) */
export function averagePour(rows: MarginRow[]) {
  const known = rows.filter((r) => r.complete && r.pour !== null && Number.isFinite(r.pour));
  return known.length ? known.reduce((s, r) => s + r.pour!, 0) / known.length : null;
}
