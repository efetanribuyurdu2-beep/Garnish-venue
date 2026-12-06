// npm test — cost and margin (src/lib/cost.ts): a recipe's pour cost, the 0% version's, VAT, the target and the price it suggests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, averagePour, defaultUnit, health, margin, marginRows, recipeCost, shelfUse, suggestPrice } from "../src/lib/cost.ts";

const costs = (rows) => new Map(rows.map((r) => [r.id, r]));
// ₺1.400 for 700 ml of gin = ₺2/ml; Campari ₺1.050/700 ml = ₺1,5/ml; vermouth ₺750/750 ml = ₺1/ml
const shelf = costs([
  { id: "gin", unitMl: 700, unitPrice: 140000 },
  { id: "campari", unitMl: 700, unitPrice: 105000 },
  { id: "sweet-vermouth", unitMl: 750, unitPrice: 75000 },
  { id: "mint", usePrice: 1500 },
]);
const negroni = {
  id: "n", venueId: "v", sectionId: "s", slug: "negroni", name: { tr: "Negroni", en: "Negroni" }, description: { tr: "", en: "" },
  price: 72000, kind: "cocktail", available: true, position: 0, extraAllergens: [],
  recipe: { parts: [{ id: "gin", ml: 30 }, { id: "campari", ml: 30 }, { id: "sweet-vermouth", ml: 30 }], method: "stir", glass: "rocks", ice: "sphere", garnish: "orange-twist" },
};

test("a recipe costs what it pours: ml × the bottle's price per ml, plus the bar's extra", () => {
  const r = recipeCost(negroni.recipe.parts, shelf, 1000);
  assert.equal(r.cost, 6000 + 4500 + 3000 + 1000);
  assert.equal(r.complete, true);
  assert.deepEqual(r.missing, []);
});

test("a handful of herbs costs a price per use; what has no price is named, not guessed", () => {
  const r = recipeCost([{ id: "white-rum", ml: 50 }, { id: "mint", ml: 0 }, { id: "lime", ml: 25 }], shelf);
  assert.equal(r.cost, 1500);
  assert.equal(r.complete, false);
  assert.deepEqual(r.missing, ["white-rum", "lime"]);
});

test("the pour cost is measured on the price without VAT", () => {
  const m = margin(72000, 13500, 20); // ₺720 with 20% VAT = ₺600 net
  assert.equal(m.net, 60000);
  assert.equal(m.pour, 22.5);
  assert.equal(m.profit, 46500);
});

test("the suggested price brings the pour cost back to the target, rounded up to ₺10", () => {
  // cost ₺135 at 22% → ₺613,6 net → ₺736,4 with VAT → ₺740
  assert.equal(suggestPrice(13500, 22, 20), 74000);
  assert.equal(suggestPrice(0, 22, 20), 0);
  const back = margin(suggestPrice(13500, 22, 20), 13500, 20);
  assert.ok(back.pour <= 22);
});

test("health: at the target is good, up to five points over is to watch, more is high", () => {
  assert.equal(health(22, 22), "good");
  assert.equal(health(26.9, 22), "watch");
  assert.equal(health(27.5, 22), "high");
  assert.equal(health(null, 22), "unknown");
});

test("one row per price: a cocktail, its 0% version (on its own stand-ins and the lower VAT), a wine and its bottle", () => {
  const withZero = { ...negroni, zeroPrice: 44000 };
  const wine = { ...negroni, id: "w", slug: "kalecik", kind: "wine", recipe: undefined, price: 52000, details: { style: "red", alt: { label: { tr: "Şişe", en: "Bottle" }, price: 240000 } } };
  const atelier = { ...negroni, id: "a", slug: "kendi-kokteylin", kind: "other", recipe: undefined, details: { style: "atelier" } };
  const rows = marginRows([withZero, wine, atelier], shelf, new Map([["w", { itemId: "w", cost: 9000 }]]), { ...DEFAULT_SETTINGS, extra: 0 });
  assert.deepEqual(rows.map((r) => r.key), ["n:original", "n:zero", "w:original", "w:alt"], "the guest Atelier is left out");
  const [o, z, w, b] = rows;
  assert.equal(o.vat, 20);
  assert.equal(o.cost, 13500);
  assert.equal(o.suggestion, 74000, "22.5% is over the 22% target");
  assert.equal(z.vat, 10, "the 0% version takes the lower VAT");
  assert.equal(z.complete, false, "its stand-ins have no price yet");
  assert.ok(z.missing.includes("zero-gin"));
  assert.equal(z.suggestion, null, "no suggestion on an incomplete cost");
  assert.equal(w.recipe, false);
  assert.equal(w.cost, 9000);
  assert.equal(Math.round(w.pour * 10) / 10, 20.8);
  assert.equal(w.suggestion, null);
  assert.equal(b.cost, null, "the bottle has no cost yet");
});

test("the shelf: the bottles the menu pours, 0% stand-ins of drinks sold alcohol-free included, most used first", () => {
  const sour = { ...negroni, id: "s", slug: "gin-sour", recipe: { ...negroni.recipe, parts: [{ id: "gin", ml: 50 }, { id: "lemon", ml: 25 }, { id: "mint", ml: 0 }] } };
  const use = shelfUse([{ ...negroni, zeroPrice: 44000 }, sour]);
  assert.equal(use[0].id, "gin");
  assert.equal(use[0].drinks.length, 2);
  assert.ok(use.some((u) => u.id === "zero-gin"));
  const mint = use.find((u) => u.id === "mint");
  assert.equal(mint.byUse, true);
  assert.equal(mint.byMl, false);
});

test("usual bottle sizes and the average", () => {
  assert.equal(defaultUnit("gin"), 700);
  assert.equal(defaultUnit("sweet-vermouth"), 750);
  assert.equal(defaultUnit("egg-white"), 30);
  assert.equal(defaultUnit("soda"), 200);
  assert.equal(averagePour([{ complete: true, pour: 20 }, { complete: true, pour: 30 }, { complete: false, pour: 5 }]), 25);
  assert.equal(averagePour([]), null);
});
