// The guest languages: every text a guest reads exists in all seven, the fallbacks, and the formats.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LANG, LANGS, dir, locale, money, percent, pick, t, tx } from "../src/lib/i18n.ts";
import { ALLERGENS } from "../src/lib/allergens.ts";
import { MOODS } from "../src/lib/moods.ts";
import { FRAMES, suggestName } from "../src/lib/atelierKit.ts";
import { KIND_LABEL, STYLES } from "../src/lib/itemLook.ts";
import { readFileSync } from "node:fs";

const MORE = LANGS.filter((l) => l !== "tr" && l !== "en");

test("seven languages, Arabic right to left", () => {
  assert.deepEqual(LANGS, ["tr", "en", "ru", "de", "ar", "fr", "es"]);
  assert.equal(dir("ar"), "rtl");
  for (const l of LANGS.filter((x) => x !== "ar")) assert.equal(dir(l), "ltr");
  for (const l of LANGS) assert.ok(LANG[l].native && LANG[l].tr && LANG[l].code === l.toUpperCase());
});

test("a text missing in a language falls back to English, then Turkish", () => {
  assert.equal(pick({ tr: "Limon", en: "Lemon", ru: "Лимон" }, "ru"), "Лимон");
  assert.equal(pick({ tr: "Limon", en: "Lemon" }, "de"), "Lemon");
  assert.equal(pick({ tr: "Limon", en: "" }, "fr"), "Limon");
  assert.equal(pick({ tr: "", en: "Lemon" }, "tr"), "Lemon");
  assert.equal(pick(undefined, "es"), "");
  assert.deepEqual(tx({ tr: { a: 1 }, en: { a: 2 } }, "ar"), { a: 2 });
  assert.deepEqual(tx({ tr: { a: 1 }, en: { a: 2 }, ar: { a: 3 } }, "ar"), { a: 3 });
});

test("money, strength and the decimal sign follow the language", () => {
  assert.equal(money(62000, "TRY", "tr"), "₺620");
  assert.equal(money(62000, "TRY", "en"), "₺620");
  assert.match(money(62050, "TRY", "de"), /^620,50\s₺$/);
  assert.match(money(62000, "TRY", "ar"), /620/); // Western digits, as on the printed list
  assert.equal(percent(0.148, "tr"), "%14,8");
  assert.match(percent(0.148, "ru"), /^14,8\s%$/);
  assert.match(percent(0.148, "fr"), /^14,8\s%$/);
  assert.equal(percent(0.148, "en"), "14.8%");
  assert.ok(locale("ar").includes("nu-latn"));
});

test("the guest's words exist in every language", () => {
  const keys = ["menu", "prefs", "zeroOnly", "avoid", "allergens", "estimate", "printed", "poweredBy", "counted", "draftBody", "language", "ownCocktail"];
  for (const l of MORE) for (const k of keys) assert.ok(t(k, l) && t(k, l) !== t(k, "en"), `${k} in ${l}`);
  for (const l of MORE) {
    for (const a of ALLERGENS) assert.ok(a.name[l], `allergen ${a.id} in ${l}`);
    for (const m of MOODS) assert.ok(m.name[l] && m.hint[l], `mood ${m.id} in ${l}`);
    for (const f of FRAMES) assert.ok(f.hint[l], `frame ${f.id} in ${l}`);
    for (const k of Object.values(KIND_LABEL)) assert.ok(k[l], `kind ${k.en} in ${l}`);
    for (const group of Object.values(STYLES)) for (const s of Object.values(group)) assert.ok(s.label[l], `style ${s.label.en} in ${l}`);
  }
  assert.equal(suggestName("maison", "sour", "de"), "Goldene Stunde Sour");
  assert.equal(suggestName("cosmos", "highball", "ru", 1), "Орбита Highball");
});

test("each component's own table has all seven languages", () => {
  for (const f of ["src/components/Recommender.tsx", "src/components/Atelier.tsx", "src/components/GuestDock.tsx", "src/app/yazdir/[venue]/page.tsx"]) {
    const src = readFileSync(f, "utf8");
    for (const l of MORE) assert.match(src, new RegExp(`\\n  ${l}: \\{`), `${f} has ${l}`);
  }
});

test("the database accepts the same languages", () => {
  const sql = readFileSync("supabase/migrations/0010_languages.sql", "utf8");
  const list = LANGS.map((l) => `'${l}'`).join(", ");
  assert.ok(sql.split(list).length - 1 >= 4, "every check names all seven");
});
