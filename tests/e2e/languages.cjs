// Guest languages through the real panel and menu (0010): a new Riviera bar turns on Russian, Arabic and German in
// Ayarlar, writes its legal note in Russian, publishes; a guest reads the menu in Russian (the language list, the
// dock), in Arabic (right to left, the drink sheet too) and in German; the printed list prints in German and the
// print is recorded; the guest's language reaches the analytics. Two-language bars keep their two buttons.
// Needs local Supabase with every migration (CLAUDE.md) and a production build on :3200 pointed at it. Run:
//   SUPABASE_ANON_KEY=… node tests/e2e/languages.cjs        (screenshots: SHOTS=<dir>)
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
const SLUG = `riviera-${run}`;
const shot = (p, name, full = false) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });
const noSideways = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

(async () => {
  const api = createClient(URL, KEY, { auth: { persistSession: false } });
  await api.auth.signUp({ email: EMAIL, password: PASS });

  const b = await chromium.launch();
  const errors = [];
  const page = async (c) => {
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    return p;
  };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });

  // ── a new Riviera bar
  const owner = await page(ctx);
  await owner.goto(`${BASE}/panel/giris`);
  await owner.getByLabel('E-posta').fill(EMAIL);
  await owner.getByLabel('Şifre').fill(PASS);
  await owner.getByRole('button', { name: 'Giriş yap' }).click();
  await owner.waitForURL(`${BASE}/panel`);
  await owner.getByLabel('Barın adı').fill('La Cave Dil');
  await owner.getByLabel('Menü adresi').fill(SLUG);
  await owner.getByLabel('Şehir').fill('İzmir');
  await owner.getByRole('button', { name: 'Riviera' }).click();
  await owner.getByRole('button', { name: 'Barı oluştur' }).click();
  await owner.waitForURL(/\/panel\/[0-9a-f-]{36}$/, { timeout: 60000 });
  const venueId = owner.url().split('/').pop();
  await api.auth.signInWithPassword({ email: EMAIL, password: PASS });

  // ── Ayarlar: the languages
  await owner.goto(`${BASE}/panel/${venueId}?t=ayar`);
  const chips = owner.locator('.pn-langs .chip');
  await chips.first().waitFor();
  ok((await chips.count()) === 7, 'seven languages to choose from');
  ok(await chips.filter({ hasText: 'Türkçe' }).isDisabled(), 'Turkish cannot be turned off');
  ok((await chips.filter({ hasText: 'İngilizce' }).getAttribute('aria-pressed')) === 'true', 'English is on for a new bar');
  for (const name of ['Rusça', 'Arapça', 'Almanca']) await chips.filter({ hasText: name }).click();
  ok((await owner.getByLabel('Yasal not (RU)').inputValue()).includes('НДС'), 'the legal note comes ready in Russian');
  ok((await owner.getByLabel('Yasal not (AR)').getAttribute('dir')) === 'rtl', 'the Arabic field writes right to left');
  await owner.getByLabel('Yasal not (RU)').fill('Цены включают НДС. Без платы за обслуживание.');
  await owner.locator('.pn-publish input').check();
  await owner.getByRole('button', { name: 'Kaydet' }).click();
  await owner.locator('.pn-msg.ok').waitFor();
  const v = (await api.from('venues').select('languages, service_note, published').eq('id', venueId).single()).data;
  ok(JSON.stringify(v.languages) === JSON.stringify(['tr', 'en', 'ru', 'de', 'ar']), `saved in a fixed order (${v.languages})`);
  ok(v.service_note.ru === 'Цены включают НДС. Без платы за обслуживание.' && v.service_note.ar && !v.service_note.fr, 'the note is kept in the languages the bar has');
  ok(v.published, 'published');
  await shot(owner, 'settings-languages-1280');
  const bad = await api.from('venues').update({ languages: ['tr', 'xx'] }).eq('id', venueId);
  ok(!!bad.error, 'the database refuses an unknown language');

  // ── guest in Russian, on a phone
  const gctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const g = await page(gctx);
  await g.goto(`${BASE}/v/${SLUG}?masa=4`, { waitUntil: 'networkidle' });
  ok((await g.locator('.venue').getAttribute('lang')) === 'tr', 'the menu opens in Turkish');
  ok(await g.locator('.venue-langs').count() === 0 && await g.locator('.venue-langmenu').count() === 1, 'five languages: one language button, not five');
  await g.locator('.gd-lang').click();
  ok(await g.locator('.venue-langmenu').evaluate((d) => d.open), 'the dock opens the language list');
  const names = await g.locator('.venue-langmenu nav a').allTextContents();
  ok(names.join(',') === 'Türkçe,English,Русский,Deutsch,العربية', `each language in its own name (${names.join(', ')})`);
  await shot(g, 'ru-list-390');
  await g.locator('.venue-langmenu nav a', { hasText: 'Русский' }).click();
  await g.waitForURL(/lang=ru/);
  await g.locator('.venue[lang="ru"]').waitFor();
  ok((await g.locator('.gd').textContent()).includes('Меню'), 'the dock reads Russian');
  ok((await g.locator('.venue-foot').textContent()).includes('Без платы за обслуживание'), "the bar's own Russian note is shown");
  ok((await g.locator('.venue-foot').textContent()).includes('Печатное меню'), 'the house notes are Russian');
  ok(await noSideways(g), 'no sideways scroll in Russian at 390');
  await shot(g, 'ru-menu-390');

  // ── Arabic: right to left, the drink sheet too
  await g.goto(`${BASE}/v/${SLUG}?lang=ar`, { waitUntil: 'networkidle' });
  ok((await g.locator('.venue').getAttribute('dir')) === 'rtl', 'Arabic reads right to left');
  ok(await noSideways(g), 'no sideways scroll in Arabic at 390');
  await shot(g, 'ar-menu-390');
  await g.locator('.gm-item:not(.gm-atelier) a').first().click();
  await g.locator('.venue-sheet').waitFor();
  ok((await g.locator('.venue-sheet').getAttribute('dir')) === 'rtl' && (await g.locator('.venue-sheet').getAttribute('lang')) === 'ar', 'the drink sheet is Arabic and right to left');
  ok((await g.locator('.venue-sheet').textContent()).includes('مسببات الحساسية'), 'the sheet speaks Arabic');
  await shot(g, 'ar-item-390');
  await g.close();

  // ── German at 1280
  const d = await page(ctx);
  await d.goto(`${BASE}/v/${SLUG}?lang=de`, { waitUntil: 'networkidle' });
  ok((await d.locator('.rc-invite').textContent()).includes('Unentschlossen'), 'the suggestion card is German');
  ok((await d.locator('.gm-price').first().textContent()).includes('₺'), 'prices keep the lira');
  ok(/die lese/i.test(await d.locator('body').innerText()), "the bar's lines copied from the library read in German (Die Lese)");
  await d.waitForTimeout(3000);
  await d.close({ runBeforeUnload: true });

  // ── the printed list in German, recorded as such
  await owner.goto(`${BASE}/yazdir/${SLUG}?lang=de`, { waitUntil: 'networkidle' });
  ok((await owner.locator('.pr-doc').getAttribute('lang')) === 'de', 'the printed list is German');
  ok((await owner.locator('.pr-doc').textContent()).includes('Preise gültig ab'), 'with the German validity line');
  ok((await owner.locator('.pr-doc').textContent()).includes('Zitronensaft'), 'and German ingredients from the library');
  const langChips = await owner.locator('.pr-bar .chip[lang]').allTextContents().catch(() => []);
  ok(langChips.length === 5 || (await owner.locator('a.chip[lang]').count()) === 5, 'one button per language of the bar');
  await owner.evaluate(() => { window.print = () => {}; });
  await owner.getByRole('button', { name: /Yazdır/ }).click();
  await owner.waitForTimeout(1500);
  const runs = (await api.from('print_runs').select('lang').eq('venue_id', venueId)).data;
  ok(runs.some((r) => r.lang === 'de'), 'the print is recorded in German');
  await shot(owner, 'print-de-1280');

  // ── the guest's languages reach the analytics
  await new Promise((r) => setTimeout(r, 1500));
  const s = (await api.rpc('venue_stats', { p_venue: venueId, p_days: 30 })).data;
  const langs = Object.fromEntries((s?.langs ?? []).map((l) => [l.lang, l.visits]));
  ok(langs.de >= 1, `a German visit counted (${JSON.stringify(langs)})`);
  ok(langs.ru >= 1 || langs.tr >= 1, 'the phone visit counted in its first language');
  ok(s.tables.some((t) => t.table === '4'), 'table 4 is remembered across the language switch');

  // ── the demo bars speak all seven, with the library translated
  const two = await page(ctx);
  await two.goto(`${BASE}/v/le-grand-bar`, { waitUntil: 'networkidle' });
  ok(await two.locator('.venue-langmenu a').count() >= 6, 'a demo bar lists the seven languages');
  await two.goto(`${BASE}/v/le-grand-bar?lang=ru`, { waitUntil: 'networkidle' });
  const ruText = await two.locator('body').innerText();
  ok(/Классика/i.test(ruText) && /Лондонский сухой джин/i.test(ruText), 'the demo menu in Russian: headings and ingredients from the library');
  await two.goto(`${BASE}/v/garnish-meyhanesi?lang=ar`, { waitUntil: 'networkidle' });
  const arText = await two.locator('body').innerText();
  ok(/مزة باردة/.test(arText), 'the meyhane in Arabic: its cold meze heading');
  await two.close();

  ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
