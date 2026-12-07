// "Çevir": what the panel asks for, what the server accepts, and what it keeps of the model's reply.
import { test } from "node:test";
import assert from "node:assert/strict";
import { keepL, missing, prompt, readAsks, readReply, remaining, schema, MAX_TEXTS, MAX_CHARS } from "../src/lib/translate.ts";

test("missing: only the bar's languages that are empty; English only for texts that are not names", () => {
  const langs = ["tr", "en", "ru", "ar"];
  assert.deepEqual(missing({ tr: "Kına Gecesi", en: "" }, langs, "name"), ["ru", "ar"]);
  assert.deepEqual(missing({ tr: "Nar, sumak", en: "" }, langs, "description"), ["en", "ru", "ar"]);
  assert.deepEqual(missing({ tr: "Nar, sumak", en: "Pomegranate, sumac", ru: "Гранат, сумах" }, langs, "description"), ["ar"]);
  assert.deepEqual(missing({ tr: "a", en: "a", ru: "  " }, ["tr", "en", "ru"], "name"), ["ru"], "blank counts as empty");
  assert.deepEqual(missing({ tr: "", en: "" }, langs, "story"), [], "nothing to translate");
  assert.deepEqual(missing({ tr: "x", en: "x", de: "y" }, ["tr", "en", "ru"], "name"), ["ru"], "a language the bar has not chosen is not asked");
});

test("readAsks accepts a clean request and refuses anything off", () => {
  const ok = [{ id: "name", kind: "name", tr: " Kına Gecesi ", en: "", langs: ["ru", "ru", "de"] }];
  assert.deepEqual(readAsks(ok), [{ id: "name", kind: "name", tr: "Kına Gecesi", en: undefined, langs: ["ru", "de"] }]);
  const bad = [
    undefined,
    [],
    "x",
    [{ ...ok[0], id: "bad id!" }],
    [{ ...ok[0], kind: "poem" }],
    [{ ...ok[0], langs: ["tr"] }],
    [{ ...ok[0], langs: ["it"] }],
    [{ ...ok[0], langs: [] }],
    [{ ...ok[0], tr: "", en: " " }],
    [{ ...ok[0], tr: "x".repeat(MAX_CHARS + 1) }],
    [ok[0], ok[0]],
    Array.from({ length: MAX_TEXTS + 1 }, (_, i) => ({ ...ok[0], id: `t${i}` })),
  ];
  for (const b of bad) assert.equal(readAsks(b), null, JSON.stringify(b)?.slice(0, 80));
});

test("the prompt carries each text with its languages; the schema asks for exactly those", () => {
  const asks = readAsks([
    { id: "name", kind: "name", tr: "Kına Gecesi", en: "Kına Gecesi", langs: ["ru", "ar"] },
    { id: "description", kind: "description", tr: "Nar · Sumak", en: "Pomegranate · Sumac", langs: ["en", "ru"] },
  ]);
  const p = JSON.parse(prompt(asks, "Garnish Meyhanesi"));
  assert.equal(p.bar, "Garnish Meyhanesi");
  assert.deepEqual(Object.keys(p.languages).sort(), ["ar", "en", "ru"]);
  assert.equal(p.texts[0].en, undefined, "the same English as the Turkish is left out");
  assert.equal(p.texts[1].en, "Pomegranate · Sumac");
  assert.deepEqual(p.texts[1].translate_to, ["en", "ru"]);
  const s = schema(asks);
  assert.deepEqual(s.properties.texts.items.required.sort(), ["ar", "en", "id", "ru"]);
  assert.equal(s.properties.texts.items.additionalProperties, false);
});

test("readReply keeps only what was asked, trimmed and of a sane length", () => {
  const asks = readAsks([
    { id: "name", kind: "name", tr: "Kına Gecesi", en: "", langs: ["ru"] },
    { id: "story", kind: "story", tr: "Kısa bir hikâye.", en: "", langs: ["en", "de"] },
  ]);
  const reply = JSON.stringify({
    texts: [
      { id: "name", ru: " «Kına Gecesi» ", de: "should be dropped: not asked" },
      { id: "story", en: "A short story.", de: "" },
      { id: "story", en: "a second copy is ignored" },
      { id: "ghost", ru: "not asked" },
      { id: "name", ru: "x".repeat(500) },
    ],
  });
  assert.deepEqual(readReply(reply, asks), [
    { id: "name", lang: "ru", text: "Kına Gecesi", source: "ai" },
    { id: "story", lang: "en", text: "A short story.", source: "ai" },
  ]);
  assert.deepEqual(readReply("not json", asks), []);
  assert.deepEqual(readReply('{"texts": 3}', asks), []);
});

test("remaining drops what the library already answered; keepL saves the bar's languages", () => {
  const asks = readAsks([{ id: "d", kind: "description", tr: "Cin · Campari", en: "Gin · Campari", langs: ["ru", "de"] }]);
  assert.deepEqual(remaining(asks, [{ id: "d", lang: "ru", text: "Джин · Campari", source: "library" }])[0].langs, ["de"]);
  assert.deepEqual(remaining(asks, [{ id: "d", lang: "ru", text: "", source: "library" }, { id: "d", lang: "de", text: "", source: "library" }]), []);
  assert.deepEqual(keepL({ tr: " Ad ", en: "", ru: " Имя ", de: "", ar: "اسم" }, ["tr", "en", "ru", "de"]), { tr: "Ad", en: "Ad", ru: "Имя" });
});
