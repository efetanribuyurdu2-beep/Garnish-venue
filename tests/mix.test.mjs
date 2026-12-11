// The Atelier runs the balance maths on the phone with the shelf it was sent (src/lib/mix.ts).
// It must stay the same maths as the core's `analyse` (src/lib/balance.ts): checked on every library cocktail and its 0% version.
import { test } from "node:test";
import assert from "node:assert/strict";
import { COCKTAILS } from "../src/data/cocktails.ts";
import { ingredientById } from "../src/data/ingredients.ts";
import { analyse } from "../src/lib/balance.ts";
import { analyseWith } from "../src/lib/mix.ts";
import { toZero } from "../src/lib/zero.ts";

test("analyseWith gives exactly what analyse gives, on every library cocktail and its alcohol-free version", () => {
  assert.ok(COCKTAILS.length > 80);
  for (const c of COCKTAILS) {
    for (const parts of [c.parts, toZero(c.parts)]) {
      assert.deepEqual(analyseWith(parts, c.method, ingredientById), analyse(parts, c.method), c.id);
    }
  }
});

test("shaken dilution lands where Dave Arnold measured (Liquid Intelligence)", () => {
  // his classic Daiquiri, 2 oz rum, ¾ lime, ¾ simple, shaken: about 15% ABV, about 5¼ oz
  const parts = [{ id: "white-rum", ml: 60 }, { id: "lime", ml: 22.5 }, { id: "simple", ml: 22.5 }];
  for (const a of [analyse(parts, "shake"), analyseWith(parts, "shake", ingredientById)]) {
    assert.ok(a.abv > 0.14 && a.abv < 0.16, `Daiquiri ${(a.abv * 100).toFixed(1)}%`);
    assert.ok(a.finalVolume > 150 && a.finalVolume < 170, `Daiquiri ${a.finalVolume.toFixed(0)} ml`);
  }
  // a shaken drink never takes on more water than its own volume (the first edition's misprint did)
  for (const c of COCKTAILS.filter((x) => x.method === "shake" || x.method === "dryshake")) {
    assert.ok(analyse(c.parts, c.method).dilution < 0.7, `${c.id}: shaken dilution`);
  }
});
