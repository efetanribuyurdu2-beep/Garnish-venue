// Email letters: the Supabase templates keep their placeholders, the invitation escapes what a bar typed,
// every link is the one meant, and the text twin carries it too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTH_KINDS, authEmail, inviteEmail } from "../src/lib/email/templates.ts";
import { esc, renderHtml, safeHref, PAPER } from "../src/lib/email/render.ts";

test("every account email links to /panel/dogrula with the token hash and its type", () => {
  const want = { confirmation: ["email", "{{ .RedirectTo }}"], recovery: ["recovery", "/panel/sifre"], email_change: ["email_change", "/panel"], magic_link: ["email", "/panel"] };
  for (const kind of AUTH_KINDS) {
    const { subject, html } = authEmail(kind);
    assert.match(subject, /^Garnish Venue · /);
    const [type, next] = want[kind];
    const href = `{{ .SiteURL }}/panel/dogrula?token_hash={{ .TokenHash }}&amp;type=${type}&amp;next=${next}`;
    assert.ok(html.includes(`href="${href}"`), `${kind}: the button`);
    assert.equal(html.split(href).length - 1, 3, `${kind}: the button, the fallback link and its text`);
    assert.ok(!/\{\{(?! ?\.(SiteURL|TokenHash|RedirectTo|Email|NewEmail) ?\}\})/.test(html), `${kind}: only Supabase's placeholders`);
    assert.match(html, /<html lang="tr"/);
  }
});

test("the committed templates are the ones the code makes", () => {
  for (const kind of AUTH_KINDS) assert.equal(readFileSync(new URL(`../supabase/templates/${kind}.html`, import.meta.url), "utf8"), authEmail(kind).html, `${kind}: run scripts/email-templates.mjs`);
  const subjects = JSON.parse(readFileSync(new URL("../supabase/templates/subjects.json", import.meta.url), "utf8"));
  for (const kind of AUTH_KINDS) assert.equal(subjects[kind], authEmail(kind).subject);
});

test("the invitation wears the bar's world and escapes what the bar typed", () => {
  const m = inviteEmail({ venue: `Kına <script>alert(1)</script> & "Co"`, world: "anatolia", role: "staff", email: "a@b.co", link: "https://garnish.example/panel/davet/" + "a".repeat(64), expires: new Date("2026-12-20T10:00:00Z"), from: "sahip@bar.co" });
  assert.ok(!m.html.includes("<script>"), "no markup from the name");
  assert.ok(m.html.includes("Kına &lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;Co&quot;"));
  assert.ok(m.html.includes(PAPER.anatolia.card) && m.html.includes(PAPER.anatolia.accent), "Anatolia's paper");
  assert.ok(m.html.includes('href="https://garnish.example/panel/davet/' + "a".repeat(64) + '"'));
  assert.ok(m.text.includes("Daveti aç: https://garnish.example/panel/davet/" + "a".repeat(64)), "the text twin carries the link");
  assert.match(m.text, /20 Aralık 2026/);
  assert.match(m.html, /personel olarak/);
  assert.match(m.subject, / · Ekibe davet$/);
  assert.match(m.text, /sahip@bar\.co, sizi/);
});

test("every style attribute is closed where it should be (font names in single quotes)", () => {
  const all = [...AUTH_KINDS.map((k) => authEmail(k).html), ...["maison", "anatolia", "cosmos", "jazz", "sakura", "alchemist", "tiki", "boreal", "riviera"].map((w) => inviteEmail({ venue: "Bar", world: w, role: "manager", email: "a@b.co", link: "https://x.y/panel/davet/" + "b".repeat(64), expires: new Date() }).html)];
  for (const html of all) {
    for (const m of html.matchAll(/style="([^"]*)"(.)/g)) assert.match(m[2], /[\s>\/]/, `style="${m[1].slice(0, 60)}…" runs into ${m[2]}`);
    assert.ok(!/<(td|p|a|h1|div)[^>]*\s"[^>]*>/.test(html), "no stray quote in a tag");
  }
});

test("links: only http(s) and the Supabase site address get through", () => {
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("https://a.b/?x=1&y=2"), "https://a.b/?x=1&amp;y=2");
  assert.equal(esc(`<a href="x">'`), "&lt;a href=&quot;x&quot;&gt;&#39;");
  const h = renderHtml({ preheader: "p", kicker: "k", title: "t", paragraphs: [], button: { label: "b", href: "data:text/html,x" }, foot: "f" });
  assert.ok(h.includes('href="#"') && !h.includes("data:text"));
});
