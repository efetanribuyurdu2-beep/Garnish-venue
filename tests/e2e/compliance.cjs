// The compliance layer through the real panel (0007): a new bar starts with every line unconfirmed and its
// printed list never printed; the owner confirms lines in Denetim, prints the list from the print page (the
// print is recorded), then a price change makes the list out of date on every tab until it is printed again.
// The editor warns when a change drops a line's confirmation and can confirm while saving; guests see the
// date on a drink's page, and the printed list says so once every line is confirmed.
// Needs local Supabase with every migration (CLAUDE.md) and a production build on :3200 pointed at it. Run:
//   SUPABASE_ANON_KEY=… node tests/e2e/compliance.cjs        (screenshots: SHOTS=<dir>)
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
const SLUG = `meyhane-${run}`;
const shot = (p, name, full = false) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });
// a garnish other than the line's own
async function otherGarnish(p) {
  const sel = p.getByLabel('Süsleme');
  const cur = await sel.inputValue();
  const opts = await sel.locator('option').evaluateAll((os) => os.map((o) => o.value));
  await sel.selectOption(opts.find((v) => v !== cur && v !== 'none'));
}
const noSideways = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

(async () => {
  const api = createClient(URL, KEY, { auth: { persistSession: false } });
  await api.auth.signUp({ email: EMAIL, password: PASS });

  const b = await chromium.launch();
  const errors = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = async (c = ctx) => {
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    return p;
  };

  // ── a new Anatolia bar with its world's menu, published
  const owner = await page();
  await owner.goto(`${BASE}/panel/giris`);
  await owner.getByLabel('E-posta').fill(EMAIL);
  await owner.getByLabel('Şifre').fill(PASS);
  await owner.getByRole('button', { name: 'Giriş yap' }).click();
  await owner.waitForURL(`${BASE}/panel`);
  await owner.getByLabel('Barın adı').fill('Meyhane Uyum');
  await owner.getByLabel('Menü adresi').fill(SLUG);
  await owner.getByLabel('Şehir').fill('İstanbul');
  await owner.getByRole('button', { name: 'Anatolia' }).click();
  await owner.getByRole('button', { name: 'Barı oluştur' }).click();
  await owner.waitForURL(/\/panel\/[0-9a-f-]{36}$/, { timeout: 60000 });
  const venueId = owner.url().split('/').pop();
  await owner.locator('.pn-tabs').waitFor();
  await api.auth.signInWithPassword({ email: EMAIL, password: PASS });
  await api.from('venues').update({ published: true }).eq('id', venueId);
  const { data: rows } = await api.from('menu_items').select('id, slug, name, price, kind').eq('venue_id', venueId).order('position');
  const total = rows.length;
  await owner.reload();
  await owner.locator('.pn-tabs').waitFor();

  await owner.locator('.pn-banner').waitFor();
  ok((await owner.locator('.pn-banner').textContent()).includes('henüz basılmadı'), 'a published bar without a printed list is told so on the menu tab');
  ok((await owner.locator('.pn-nudge').textContent()).includes(`${total} satır`), `and that its ${total} lines wait for a check`);
  ok((await owner.locator('.pn-checked').count()) === 0, 'no line carries a check mark yet');

  // ── Denetim: confirm three lines
  await owner.getByRole('button', { name: 'Denetim' }).click();
  await owner.locator('.pn-verify').waitFor();
  ok((await owner.locator('.pn-banner').count()) === 0, 'Denetim shows the list’s state in its own card, not the banner');
  ok((await owner.locator('.pn-printstate h2').textContent()).includes('Henüz basılmadı'), 'which says it was never printed');
  ok((await owner.locator('.pn-meter-label').textContent()).startsWith(`0 / ${total}`), 'nothing confirmed yet');
  const firstRow = owner.locator('.pn-v-row').first();
  ok((await firstRow.locator('.pn-v-inside').first().textContent()).length > 3, 'each line shows its ingredients');
  ok((await owner.locator('.pn-v-row .pn-v-allergen').count()) > 0, 'and its allergens');
  ok((await owner.locator('.pn-v-zero').count()) > 0, 'and its 0% version’s, where it has one');
  for (let i = 0; i < 3; i++) await owner.locator('.pn-v-row .pn-v-pick').nth(i).check();
  ok((await owner.locator('.pn-v-actions').textContent()).includes('3 satır seçili'), 'three lines picked');
  await shot(owner, 'denetim-pick-1280');
  await owner.getByRole('button', { name: 'Kontrol ettim, doğrula' }).click();
  await owner.locator('.pn-msg.ok', { hasText: '3 satır doğrulandı' }).waitFor();
  ok((await owner.locator('.pn-meter-label').textContent()).startsWith(`3 / ${total}`), 'three of them are confirmed');
  ok((await owner.locator('.pn-v-row').count()) === total - 3, 'and leave the list of lines waiting');
  await owner.getByRole('button', { name: /^Tümü/ }).click();
  ok((await owner.locator('.pn-v-row[data-state="ok"] .pn-v-state').first().textContent()).includes(EMAIL), 'the confirmed ones say when and by whom');
  ok((await owner.locator('.pn-log').textContent()).includes('Doğrulama'), 'the record lists the confirmation');
  await owner.getByRole('button', { name: /^Bekleyen/ }).click();

  // ── the printed list, printed while signed in
  const printer = await page();
  await printer.goto(`${BASE}/yazdir/${SLUG}`);
  await printer.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await printer.getByRole('button', { name: 'Yazdır · PDF kaydet' }).click();
  await printer.waitForFunction(() => window.__printed === true);
  ok((await printer.locator('.pr-recorded').textContent()).includes('kaydedildi'), 'printing the list from the print page records the print');
  ok((await printer.locator('.pr-checked').count()) === 0, 'the list does not claim every line is confirmed yet');
  await printer.close();

  await owner.bringToFront();
  await owner.evaluate(() => window.dispatchEvent(new Event('focus')));
  await owner.locator('.pn-printstate[data-state="current"]').waitFor();
  ok((await owner.locator('.pn-printstate-last').textContent()).includes(EMAIL), 'Denetim shows the list as current, printed by the owner');
  // the record reloads after the status card does
  ok(await owner.locator('.pn-log', { hasText: 'Basım' }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'the record lists the print');

  // ── a price changes: the list at the door is out of date
  const drink = rows.find((r) => r.kind === 'cocktail');
  await owner.goto(`${BASE}/panel/${venueId}/icki/${drink.id}`);
  const price = owner.getByLabel('Fiyat (₺)').first();
  await price.waitFor();
  const newPrice = Math.round(drink.price / 100) + 40;
  await price.fill(String(newPrice));
  await owner.getByRole('button', { name: 'Kaydet' }).click();
  await owner.waitForURL(`${BASE}/panel/${venueId}`);
  await owner.locator('.pn-banner[data-state="stale"]').waitFor();
  ok((await owner.locator('.pn-banner').textContent()).includes('1 fiyat değişti'), 'after a price change every tab says the printed list is out of date');
  await shot(owner, 'stale-banner-1280');
  await owner.getByRole('link', { name: 'Neler değişti?' }).click();
  await owner.locator('.pn-change-group[data-kind="price"]').waitFor();
  const change = await owner.locator('.pn-change-group[data-kind="price"] li').textContent();
  ok(change.includes(drink.name.tr) && change.includes('→'), `Denetim lists what changed, from and to (${change.replace(/\s+/g, ' ')})`);
  await shot(owner, 'denetim-stale-1280', true);

  // ── the editor: a change that drops a confirmation, and confirming while saving
  const confirmed = (await api.from('menu_items').select('id, slug, recipe').eq('venue_id', venueId).not('checked_at', 'is', null)).data.filter((r) => r.recipe);
  const a = confirmed[0];
  await owner.goto(`${BASE}/panel/${venueId}/icki/${a.id}`);
  await owner.locator('.pn-verify-line[data-state="ok"]').waitFor();
  ok((await owner.locator('.pn-verify-line').textContent()).includes('Doğrulandı'), 'a confirmed line says so in the editor');
  await otherGarnish(owner);
  await owner.locator('.pn-verify-line[data-state="drops"]').waitFor();
  ok((await owner.locator('.pn-verify-line .pn-bad').textContent()).includes('doğrulama düşer'), 'changing the garnish warns that the confirmation will drop');
  await owner.getByLabel('İçindekileri ve alerjenleri kontrol ettim; kaydederken doğrula').check();
  await owner.getByRole('button', { name: 'Kaydet' }).click();
  await owner.waitForURL(`${BASE}/panel/${venueId}`);
  ok(Boolean((await api.from('menu_items').select('checked_at').eq('id', a.id).single()).data.checked_at), 'ticking the box confirms it again on save');
  ok((await api.from('menu_items').select('slug').eq('id', a.id).single()).data.slug === a.slug, `saving keeps the drink’s address (${a.slug})`);
  const bLine = confirmed[1];
  await owner.goto(`${BASE}/panel/${venueId}/icki/${bLine.id}`);
  await owner.locator('.pn-verify-line[data-state="ok"]').waitFor();
  await otherGarnish(owner);
  await owner.getByRole('button', { name: 'Kaydet' }).click();
  await owner.waitForURL(`${BASE}/panel/${venueId}`);
  ok((await api.from('menu_items').select('checked_at').eq('id', bLine.id).single()).data.checked_at === null, 'without it, the confirmation drops');
  await owner.goto(`${BASE}/panel/${venueId}?t=denetim`);
  await owner.locator('.pn-v-row[data-state="dropped"]').waitFor();
  ok((await owner.locator('.pn-v-row[data-state="dropped"] .pn-v-state').textContent()).includes('yeniden doğrulayın'), 'Denetim asks to confirm it again');

  // ── confirm everything, the guest's view, the printed list
  await owner.getByLabel('Görünenlerin tümünü seç').check();
  await owner.getByRole('button', { name: 'Kontrol ettim, doğrula' }).click();
  await owner.locator('.pn-verify-empty').waitFor();
  ok((await owner.locator('.pn-meter-label').textContent()).startsWith(`${total} / ${total}`), 'every line confirmed');
  await owner.goto(`${BASE}/panel/${venueId}`);
  await owner.locator('.pn-items').first().waitFor();
  ok((await owner.locator('.pn-nudge').count()) === 0 && (await owner.locator('.pn-checked').count()) === total, 'the menu tab drops its reminder and marks every line');

  const guestCtx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const guest = await page(guestCtx);
  const g = await guest.goto(`${BASE}/v/${SLUG}/${a.slug}`);
  ok(g.status() === 200 && (await guest.locator('.gi-checked').textContent()).includes('doğrulandı'), 'the guest sees on a drink’s page that the bar confirmed it, and when');
  await shot(guest, 'guest-checked-390', true);
  const demo = await guest.goto(`${BASE}/v/le-grand-bar/negroni`);
  ok(demo.status() === 200 && (await guest.locator('.gi-checked').count()) === 0, 'the demo bars claim nothing');
  await guest.goto(`${BASE}/yazdir/${SLUG}`);
  ok((await guest.locator('.pr-checked').textContent()).includes('doğrulanmıştır'), 'the printed list says every line is confirmed');
  await guest.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await guest.getByRole('button', { name: 'Yazdır · PDF kaydet' }).click();
  await guest.waitForFunction(() => window.__printed === true);
  ok((await guest.locator('.pr-recorded').count()) === 0, 'a guest printing it prints, and records nothing');

  // ── printed elsewhere
  await owner.goto(`${BASE}/panel/${venueId}?t=baski`);
  await owner.locator('.pn-printstate[data-state="stale"]').waitFor();
  await owner.getByRole('button', { name: 'Başka yerden bastım, işaretle' }).click();
  await owner.locator('.pn-printstate[data-state="current"]').waitFor();
  ok((await owner.locator('.pn-printstate-last').textContent()).includes('panelden işaretlendi'), 'a list printed elsewhere can be marked from the print tab');
  await owner.getByRole('button', { name: 'Menü' }).first().click();
  await owner.locator('.pn-items').first().waitFor();
  ok((await owner.locator('.pn-banner').count()) === 0, 'and the banner is gone');

  // ── on a phone
  const phoneCtx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const phone = await page(phoneCtx);
  await phone.goto(`${BASE}/panel/giris`);
  await phone.getByLabel('E-posta').fill(EMAIL);
  await phone.getByLabel('Şifre').fill(PASS);
  await phone.getByRole('button', { name: 'Giriş yap' }).click();
  await phone.waitForURL(`${BASE}/panel`);
  await api.from('menu_items').update({ price: drink.price + 9000 }).eq('id', drink.id);
  await phone.goto(`${BASE}/panel/${venueId}`);
  await phone.locator('.pn-banner').waitFor();
  ok(await noSideways(phone), 'the banner fits a phone');
  await shot(phone, 'stale-banner-390');
  await phone.locator('.pn-tabs').getByRole('button', { name: 'Denetim' }).click();
  await phone.locator('.pn-verify').waitFor();
  await phone.getByRole('button', { name: /^Tümü/ }).click();
  ok(await noSideways(phone), 'Denetim fits a phone');
  await shot(phone, 'denetim-390', true);

  ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await b.close();
  console.log(fails ? `\n${fails} failed` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
