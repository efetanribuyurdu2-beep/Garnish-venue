// The draft preview through the real panel: an owner opens a new bar (with its world's menu) and, before
// publishing, sees the guest menu in a phone and the printed list side by side; the private link opens the
// draft for someone signed out (menu, a drink, the Atelier, the printed list, the table cards), always
// carrying the link; renewing closes the old link; "Yayına al" publishes and the plain address opens.
// Needs local Supabase with every migration (CLAUDE.md) and a production build on :3200 pointed at it. Run:
//   SUPABASE_ANON_KEY=… node tests/e2e/preview.cjs        (screenshots: SHOTS=<dir>)
const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');

const BASE = 'http://localhost:3200';
const URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const KEY = process.env.SUPABASE_ANON_KEY;
const SHOTS = process.env.SHOTS;
if (!KEY) throw new Error('set SUPABASE_ANON_KEY');
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}`); if (!c) fails++; };
const run = Date.now().toString(36);
const PASS = 'garnish-test-123';
const EMAIL = `owner.${run}@example.com`;
const SLUG = `lumiere-${run}`;
const shot = (p, name, full = true) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });
const noSideways = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

(async () => {
  await createClient(URL, KEY, { auth: { persistSession: false } }).auth.signUp({ email: EMAIL, password: PASS });

  const b = await chromium.launch();
  const errors = [];
  const refused = [];
  const page = async (width, ctxOpts = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, deviceScaleFactor: 1, ...ctxOpts });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
    p.on('response', (r) => r.status() >= 400 && refused.push(`${r.request().method()} ${new globalThis.URL(r.url()).pathname} ${r.status()}`));
    return p;
  };

  // ── the owner opens a Riviera bar with its world's menu
  const owner = await page(1280);
  await owner.goto(`${BASE}/panel/giris`);
  await owner.getByLabel('E-posta').fill(EMAIL);
  await owner.getByLabel('Şifre').fill(PASS);
  await owner.getByRole('button', { name: 'Giriş yap' }).click();
  await owner.waitForURL(`${BASE}/panel`);
  await owner.getByLabel('Barın adı').fill('Bistrot Lumière');
  await owner.getByLabel('Menü adresi').fill(SLUG);
  await owner.getByLabel('Şehir').fill('İzmir');
  await owner.getByRole('button', { name: 'Riviera' }).click();
  await owner.getByRole('button', { name: 'Barı oluştur' }).click();
  await owner.waitForURL(/\/panel\/[0-9a-f-]{36}$/, { timeout: 60000 });
  const venueId = owner.url().split('/').pop();
  await owner.locator('.pn-tabs').waitFor();

  ok((await owner.request.get(`${BASE}/v/${SLUG}`)).status() === 404, 'the new bar is not on the web yet');
  await owner.getByRole('button', { name: 'Basılı menü & QR' }).click();
  ok(await owner.getByRole('link', { name: 'Önizlemeye git' }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'the print tab sends a draft to the preview');

  // ── the preview, side by side
  await owner.getByRole('link', { name: 'Önizle', exact: true }).click();
  await owner.waitForURL(`${BASE}/panel/${venueId}/onizleme`);
  await owner.locator('.pn-preview-share .pn-url').waitFor();
  const link = (await owner.locator('.pn-preview-share .pn-url').textContent()).trim();
  ok(new RegExp(`^${BASE}/v/${SLUG}\\?taslak=[0-9a-f]{64}$`).test(link), 'the preview makes a private link to the draft');
  ok((await owner.locator('.pn-pill').textContent()) === 'Taslak', 'and says the menu is a draft');
  const token = link.split('taslak=')[1];

  const phone = owner.frameLocator('.pn-preview-phone iframe');
  await phone.locator('.wm-title').waitFor();
  ok((await phone.locator('.wm-title').textContent()) === 'Bistrot Lumière', 'the phone shows the guest menu');
  ok((await phone.locator('.venue-draft').count()) === 1, 'marked as a draft');
  ok((await phone.locator('.gm-item, [class*="gm-row"], a[href*="taslak="]').count()) > 10, 'with the world’s menu in it');
  const paper = owner.frameLocator('.pn-preview-paper iframe');
  await paper.locator('.pr-doc').waitFor();
  ok((await paper.locator('.pr-doc h1').textContent()) === 'Bistrot Lumière', 'beside it, the printed list');
  ok((await paper.locator('.pr-bar').count()) === 0 && (await paper.locator('.pr-draft').count()) === 0, 'without its toolbar inside the panel');
  const scale = await owner.locator('.pn-preview-paper iframe').evaluate((f) => new DOMMatrix(getComputedStyle(f).transform).a);
  ok(scale > 0.4 && scale < 1, `the A4 sheet keeps its layout, scaled to the pane (×${scale.toFixed(2)})`);
  ok(await noSideways(owner), 'no sideways scroll at 1280');
  await owner.waitForTimeout(800);
  await shot(owner, 'preview-1280', false);

  await owner.locator('.pn-preview-share').getByRole('button', { name: 'Kopyala' }).click();
  ok((await owner.evaluate(() => navigator.clipboard.readText())) === link, 'the link can be copied');
  ok((await owner.locator('.pn-preview-share a', { hasText: 'WhatsApp' }).getAttribute('href')).includes(encodeURIComponent(link)), 'or sent by WhatsApp');

  // ── someone signed out, on a phone, with the link
  const guest = await page(390);
  const res = await guest.goto(link);
  ok(res.status() === 200, 'the link opens for someone without an account');
  ok((await guest.locator('.venue-draft').textContent()).includes('Taslak önizleme'), 'it says this is a draft only link-holders see');
  ok((await guest.locator('meta[name="robots"]').getAttribute('content'))?.includes('noindex'), 'search engines are kept out of the draft');
  ok(await noSideways(guest), 'no sideways scroll on the phone');
  await shot(guest, 'draft-guest-390', false);
  const drinkLinks = await guest.locator(`a[href^="/v/${SLUG}/"]`).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  ok(drinkLinks.length > 5 && drinkLinks.every((h) => h.includes(`taslak=${token}`)), 'every link on the menu carries the draft link');
  const drink = drinkLinks.find((h) => !h.includes('/atelier'));
  const d = await guest.goto(`${BASE}${drink}`);
  ok(d.status() === 200 && (await guest.locator('.venue-draft').count()) === 1, 'a drink opens with the draft note');
  ok((await guest.locator('.gi-back').getAttribute('href')).includes(`taslak=${token}`), 'and its way back keeps the link');
  const atelier = drinkLinks.find((h) => h.includes('/atelier'));
  if (atelier) {
    const a = await guest.goto(`${BASE}${atelier}`);
    ok(a.status() === 200 && (await guest.locator('.venue-draft').count()) === 1, 'the guest Atelier opens too');
  }
  const pr = await guest.goto(`${BASE}/yazdir/${SLUG}?taslak=${token}`);
  ok(pr.status() === 200 && (await guest.locator('.pr-draft').count()) === 1, 'the printed list opens, saying it is a draft');
  ok((await guest.locator('.pr-bar a.chip').first().getAttribute('href')).includes(`taslak=${token}`), 'its paper options keep the link');
  ok((await guest.goto(`${BASE}/yazdir/${SLUG}/qr?taslak=${token}`)).status() === 200, 'the table cards open too');
  ok((await guest.goto(`${BASE}/v/${SLUG}`)).status() === 404, 'without the link the bar is still not there');
  ok((await guest.goto(`${BASE}/v/${SLUG}?taslak=${'0'.repeat(64)}`)).status() === 404, 'nor with a made-up link');

  // ── the owner on a phone: one pane at a time
  const small = await page(390);
  await small.goto(`${BASE}/panel/giris`);
  await small.getByLabel('E-posta').fill(EMAIL);
  await small.getByLabel('Şifre').fill(PASS);
  await small.getByRole('button', { name: 'Giriş yap' }).click();
  await small.waitForURL(`${BASE}/panel`);
  await small.goto(`${BASE}/panel/${venueId}/onizleme`);
  await small.frameLocator('.pn-preview-phone iframe').locator('.wm-title').waitFor();
  ok(await small.locator('.pn-preview-paper').isHidden(), 'on a phone the preview shows the phone first');
  await shot(small, 'preview-390-phone');
  await small.getByRole('button', { name: 'Basılı liste' }).click();
  await small.frameLocator('.pn-preview-paper iframe').locator('.pr-doc').waitFor();
  ok((await small.locator('.pn-preview-phone').isHidden()) && (await small.locator('.pn-preview-paper').isVisible()), 'and the printed list at a tap');
  ok(await noSideways(small), 'no sideways scroll on the phone');
  await small.waitForTimeout(600);
  await shot(small, 'preview-390-paper');

  // ── renewing closes the old link
  await owner.getByRole('button', { name: 'Bağlantıyı yenile' }).click();
  await owner.locator('.pn-msg.ok', { hasText: 'Yeni bağlantı' }).waitFor();
  const link2 = (await owner.locator('.pn-preview-share .pn-url').textContent()).trim();
  ok(link2 !== link && link2.includes('taslak='), 'renewing gives a new link');
  ok((await guest.goto(link)).status() === 404, 'and the old one no longer opens');

  // ── publishing from the preview
  await owner.getByRole('button', { name: 'Yayına al' }).click();
  await owner.locator('.pn-msg.ok', { hasText: 'yayında' }).waitFor();
  ok((await owner.locator('.pn-pill').textContent()) === 'Yayında', 'one tap publishes the menu');
  ok(await owner.locator('.pn-preview-share').count() === 0, 'the private link is no longer offered');
  ok((await owner.locator('.pn-preview-phone iframe').getAttribute('src')) === `/v/${SLUG}`, 'the preview now shows the live address');
  const liveRes = await guest.goto(`${BASE}/v/${SLUG}`);
  ok(liveRes.status() === 200 && (await guest.locator('.venue-draft').count()) === 0, 'guests open the plain address, with no draft note');
  ok((await guest.goto(link2)).status() === 200 && (await guest.locator('.venue-draft').count()) === 0, 'a link shared before publishing now opens the live menu');
  ok((await guest.locator('meta[name="robots"]').count()) === 0, 'which search engines may read');

  ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  const expected = (r) => r.startsWith(`GET /v/${SLUG} 404`);
  ok(refused.every(expected), `the only refused requests are the expected 404s${refused.filter((r) => !expected(r)).length ? ' (' + refused.filter((r) => !expected(r)).join(' | ') + ')' : ''}`);
  await b.close();
  console.log(fails ? `\n${fails} failed` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
