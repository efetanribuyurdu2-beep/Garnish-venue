// The Garnish library in Russian, German, Arabic, French and Spanish: every text a guest can meet
// on a demo menu, the printed list or the Atelier, or that a bar copies from the panel's library.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEMO_MENUS } from "../src/repo/demo.ts";
import { INGREDIENTS } from "../src/data/ingredients.ts";
import { GARNISHES, COCKTAILS } from "../src/data/cocktails.ts";
import { LIBRARY } from "../src/data/kitchen.ts";
import { HEAD } from "../src/lib/worldMenu.ts";
import { WORLDS } from "../src/data/worlds.ts";
import { ATELIER_INTRO } from "../src/lib/atelier.ts";
import { TABLES, libraryText } from "../src/lib/library.ts";
import { localise, pick } from "../src/lib/i18n.ts";

const MORE = ["ru", "de", "ar", "fr", "es"];

function texts() {
  const out = new Map();
  const add = (l, where) => { if (l && typeof l.tr === "string" && typeof l.en === "string" && l.en.trim() && !out.has(l.en)) out.set(l.en, { tr: l.tr, where }); };
  const walk = (o, where, depth = 0) => {
    if (!o || typeof o !== "object" || depth > 6) return;
    if (typeof o.tr === "string" && typeof o.en === "string") return add(o, where);
    for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, where, depth + 1);
  };
  for (const i of INGREDIENTS) add(i.name, "ingredient");
  for (const g of Object.values(GARNISHES)) add(g, "garnish");
  for (const c of COCKTAILS) { add(c.name, c.id); add(c.description, c.id); add(c.story, c.id); }
  for (const m of DEMO_MENUS) {
    walk(m.sections, m.venue.slug);
    for (const it of m.items) { add(it.name, it.slug); add(it.description, it.slug); add(it.story, it.slug); walk(it.details, it.slug); }
    add(m.venue.tagline, m.venue.slug); add(m.venue.footer, m.venue.slug); add(m.venue.serviceNote, m.venue.slug);
  }
  for (const x of LIBRARY) walk(x, "kitchen");
  walk(HEAD, "menu heads");
  walk(ATELIER_INTRO, "atelier");
  for (const w of WORLDS) add(w.greeting, w.id);
  return out;
}

test("every library text that differs in Turkish and English is in all five tables", () => {
  const missing = [];
  for (const [en, { tr, where }] of texts()) {
    if (tr === en) continue; // a name kept in every language (Negroni, Campari)
    for (const l of MORE) if (!libraryText(en, l)) missing.push(`${l} · ${where} · ${en}`);
  }
  assert.deepEqual(missing.slice(0, 20), [], `${missing.length} missing`);
});

test("the five tables hold the same texts, none empty, no stray English keys", () => {
  const keys = Object.keys(TABLES.ru).sort();
  for (const l of MORE) {
    assert.deepEqual(Object.keys(TABLES[l]).sort(), keys, l);
    for (const [en, x] of Object.entries(TABLES[l])) assert.ok(x.trim(), `${l}: ${en}`);
  }
});

test("pick reads the library; the bar's own words win; English when unknown", () => {
  const gin = { tr: "London Dry Cin", en: "London Dry Gin" };
  assert.equal(pick(gin, "ru"), "Лондонский сухой джин");
  assert.equal(pick(gin, "ar"), "جن لندن الجاف");
  assert.equal(pick(gin, "tr"), "London Dry Cin");
  assert.equal(pick({ ...gin, de: "Unser Gin" }, "de"), "Unser Gin");
  assert.equal(pick({ tr: "Ev yapımı", en: "Our own house special" }, "fr"), "Our own house special");
});

test("an ingredient line joined by · is translated part by part, names kept", () => {
  assert.equal(libraryText("London Dry Gin · Campari · Sweet Vermouth", "de"), "London Dry Gin · Campari · Roter Wermut");
  assert.equal(libraryText("Lemon Juice · Something new", "de"), undefined);
});

test("localise fills only the languages asked for", () => {
  const x = localise({ tr: "Limon Suyu", en: "Lemon Juice" }, ["es", "tr"]);
  assert.equal(x.es, "Zumo de limón");
  assert.equal(x.ru, undefined);
});
