// npm test — the compliance layer's pure side (src/lib/compliance.ts): what a line's confirmation covers,
// and how the printed list's changes are told. tests/e2e/compliance-db.mjs checks the database agrees.
import { test } from "node:test";
import assert from "node:assert/strict";
import { changesContent, contentText, isStale, shownOf, staleSummary } from "../src/lib/compliance.ts";

const negroni = {
  id: "n", venueId: "v", sectionId: "s", slug: "negroni", name: { tr: "Negroni", en: "Negroni" }, description: { tr: "Cin · Campari", en: "Gin · Campari" },
  price: 76000, kind: "cocktail", available: true, position: 0, extraAllergens: [],
  recipe: { parts: [{ id: "gin", ml: 30 }, { id: "campari", ml: 30 }, { id: "sweet-vermouth", ml: 30 }], method: "stir", glass: "rocks", ice: "sphere", garnish: "orange-twist" },
};
const wine = { ...negroni, id: "w", slug: "kalecik", kind: "wine", recipe: undefined, description: { tr: "Kırmızı", en: "Red" }, details: { style: "red", origin: { tr: "Ankara", en: "Ankara" } }, extraAllergens: ["sulphites"] };

test("a cocktail's confirmation covers its bottles, garnish, 0% version and declared allergens", () => {
  assert.equal(contentText(negroni), "cocktail|campari,gin,sweet-vermouth|orange-twist||");
  const r = negroni.recipe;
  assert.equal(changesContent(negroni, { ...negroni, recipe: { ...r, parts: [...r.parts].reverse().map((p) => ({ ...p, ml: 20 })), method: "build", glass: "coupe" } }), false, "order, measures, method and glass do not matter");
  assert.equal(changesContent(negroni, { ...negroni, price: 90000, name: { tr: "N", en: "N" }, description: { tr: "x", en: "y" } }), false, "nor price, name or menu line");
  assert.equal(changesContent(negroni, { ...negroni, recipe: { ...r, parts: [...r.parts, { id: "orange-bitters", ml: 1 }] } }), true, "another bottle does");
  assert.equal(changesContent(negroni, { ...negroni, recipe: { ...r, garnish: "lemon-twist" } }), true, "so does the garnish");
  assert.equal(changesContent(negroni, { ...negroni, zeroPrice: 45000 }), true, "and offering a 0% version");
  assert.equal(changesContent(negroni, { ...negroni, extraAllergens: ["nuts"] }), true, "and a declared allergen");
});

test("wine, beer, food: the description and origin are the contents", () => {
  assert.equal(contentText(wine), "wine|Kırmızı/Red|Ankara/Ankara||sulphites");
  assert.equal(changesContent(wine, { ...wine, description: { tr: "Kırmızı, ipeksi", en: "Red" } }), true);
  assert.equal(changesContent(wine, { ...wine, zeroPrice: 100 }), false, "a 0% price means nothing for a wine");
  assert.equal(contentText({ kind: "food", description: { tr: "Yoğurt", en: "" }, extraAllergens: ["milk", "milk"] }), "food|Yoğurt/|||milk", "an empty English line is kept, allergens once");
});

test("what the panel records with a confirmation", () => {
  const s = shownOf({ ...negroni, zeroPrice: 45000 });
  assert.equal(s.name, "Negroni");
  assert.equal(s.inside.split(", ").length, 3);
  assert.ok(s.garnish);
  assert.ok(s.allergens.includes("sulphites"));
  assert.ok(s.zero && s.zero.inside.length > 0, "the 0% version too");
  assert.deepEqual({ ...shownOf(wine), name: "" }, { name: "", inside: "Kırmızı · Ankara", allergens: ["sulphites"] }, "a wine: its description and origin, its allergens");
});

test("the printed list: what makes it out of date, in one line", () => {
  const c = (kind, item = kind) => ({ item, name: { tr: item, en: item }, kind, from: 1, to: 2 });
  assert.equal(isStale({ last: null, changes: [] }), false);
  assert.equal(isStale({ last: {}, changes: [c("gone")] }), false, "a line gone from the menu does not make the list wrong");
  const s = { last: {}, changes: [c("price", "a"), c("price", "b"), c("new"), c("gone")] };
  assert.equal(isStale(s), true);
  assert.equal(staleSummary(s), "1 satır listede yok ve 2 fiyat değişti");
  assert.equal(staleSummary({ last: {}, changes: [c("price", "a"), c("content", "a")] }), "1 fiyat değişti ve 1 satırın içeriği değişti");
});
