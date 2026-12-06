// Cost and margin through the real panel (0008): a new bar starts with no costs; the owner prices the bottles in
// "Şişe fiyatları" (every bottle the menu pours, 0% stand-ins included), the margins appear in "Maliyet ve marj"
// with each cocktail's cost from its recipe, a serving cost is typed for a wine, one suggested price is applied,
// then a lower target and "apply every suggestion" bring every line back under it. 390 px without sideways scroll.
// Needs local Supabase with every migration (CLAUDE.md) and a production build on :3200 pointed at it. Run:
//   SUPABASE_ANON_KEY=… node tests/e2e/costs.cjs        (screenshots: SHOTS=<dir>)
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
const SLUG = `grand-${run}`;
const shot = (p, name, full = false) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });
const noSideways = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const tl = (k) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', maximumFractionDigits: k % 100 ? 2 : 0 }).format(k / 100);
const suggest = (cost, target, vat) => Math.ceil(((cost / (target / 100)) * (1 + vat / 100)) / 1000) * 1000;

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

  // ── a new Maison bar with its world's menu
  const owner = await page();
  await owner.goto(`${BASE}/panel/giris`);
  await owner.getByLabel('E-posta').fill(EMAIL);
  await owner.getByLabel('Şifre').fill(PASS);
  await owner.getByRole('button', { name: 'Giriş yap' }).click();
  await owner.waitForURL(`${BASE}/panel`);
  await owner.getByLabel('Barın adı').fill('Grand Maliyet');
  await owner.getByLabel('Menü adresi').fill(SLUG);
  await owner.getByLabel('Şehir').fill('İstanbul');
  await owner.getByRole('button', { name: 'Maison' }).click();
  await owner.getByRole('button', { name: 'Barı oluştur' }).click();
  await owner.waitForURL(/\/panel\/[0-9a-f-]{36}$/, { timeout: 60000 });
  const venueId = owner.url().split('/').pop();
  await owner.locator('.pn-tabs').waitFor();
  await api.auth.signInWithPassword({ email: EMAIL, password: PASS });
  const items = async () => (await api.from('menu_items').select('id, name, price, zero_price, kind, recipe, details').eq('venue_id', venueId).order('position')).data;
  const start = await items();

  // ── Fiyatlar → Maliyet ve marj: nothing known yet
  await owner.getByRole('button', { name: 'Fiyatlar' }).click();
  await owner.locator('.pn-subnav').waitFor();
  ok((await owner.locator('.pn-subnav button.on').textContent()) === 'Fiyatlar', 'the prices tab opens on the price list');
  await owner.getByRole('button', { name: 'Maliyet ve marj' }).click();
  await owner.locator('.pn-margins').waitFor();
  ok(owner.url().endsWith('?t=fiyat&v=marj'), 'the view is in the address');
  ok((await owner.getByLabel('Hedef maliyet oranı').inputValue()) === '22', 'the target starts at 22%');
  ok((await owner.getByLabel('KDV · alkollü').inputValue()) === '20' && (await owner.getByLabel('KDV · alkolsüz ve yemek').inputValue()) === '10', 'VAT starts at 20% and 10%');
  const rows = owner.locator('.pn-mrow:not(.pn-mrow-head)');
  const nRows = await rows.count();
  ok(nRows >= start.length - 1, `one row per price (${nRows} rows for ${start.length} lines)`);
  ok((await owner.locator('.pn-mrow[data-version="zero"]').count()) > 0, 'the 0% versions have their own rows');
  ok((await owner.locator('.pn-stat').nth(0).locator('strong').textContent()) === '—', 'no average pour cost yet');
  ok((await owner.locator('.pn-stat').nth(2).locator('strong').textContent()) === String(nRows), 'every row misses its cost');
  ok((await owner.locator('.pn-mmissing').count()) > 0, 'cocktails name the bottles without a price');
  await shot(owner, 'marj-empty-1280', true);

  // ── Şişe fiyatları: price every bottle at ₺1/ml (₺1000 a litre), a handful at ₺5
  await owner.getByRole('button', { name: 'Şişe fiyatlarını girin' }).click();
  await owner.locator('.pn-shelf').waitFor();
  ok(owner.url().endsWith('?t=fiyat&v=sise'), 'the bottle prices open from the summary');
  const shelfRows = owner.locator('.pn-shelf-row');
  const nShelf = await shelfRows.count();
  ok(nShelf > 5 && (await owner.locator('.pn-shelf .pn-seg button.on').textContent()) === `Eksik (${nShelf})`, `every bottle is missing at first (${nShelf})`);
  ok((await owner.locator('.pn-shelf-row .pn-mtag', { hasText: '0%' }).count()) > 0, 'the 0% stand-ins are on the shelf');
  const placeholder = await shelfRows.first().getByLabel(/şişe hacmi/).getAttribute('placeholder');
  ok(['700', '750', '1000', '200', '330', '30'].includes(placeholder), `the bottle size suggests a usual one (${placeholder} ml)`);
  let handfuls = 0;
  for (let i = 0; i < nShelf; i++) {
    const r = shelfRows.nth(i);
    if (await r.locator('.pn-shelf-bottle').count()) {
      await r.getByLabel(/şişe hacmi/).fill('1000');
      await r.getByLabel(/alış fiyatı/).fill('1000');
    }
    if (await r.locator('.pn-shelf-use').count()) {
      handfuls++;
      await r.getByLabel(/bir içkiye giden/).fill('5');
    }
  }
  ok((await owner.locator('.pn-percl').first().textContent()) === '1 cl ≈ ₺10', 'each bottle shows what a centilitre costs');
  ok((await owner.locator('.pn-v-actions').textContent()).includes(`${nShelf} malzeme değişti`), 'the save bar counts the changes');
  await shot(owner, 'sise-filled-1280');
  await owner.getByRole('button', { name: 'Fiyatları kaydet' }).click();
  await owner.locator('.pn-msg.ok', { hasText: `${nShelf} malzemenin fiyatı kaydedildi` }).waitFor();
  ok((await owner.locator('.pn-shelf .pn-seg button.on').textContent()) === 'Eksik (0)', 'nothing is missing after saving');
  ok((await owner.locator('.pn-verify-empty').textContent()).includes('Eksik fiyat kalmadı'), 'and the list says so');
  const { data: saved } = await api.from('ingredient_costs').select('ingredient_id, unit_ml, unit_price, use_price').eq('venue_id', venueId);
  ok(saved.length === nShelf && saved.filter((r) => r.unit_price !== null).every((r) => r.unit_ml === 1000 && r.unit_price === 100000), 'the prices are stored per bottle, in kuruş');
  ok(saved.filter((r) => r.use_price === 500).length === handfuls, `the handfuls (${handfuls} on this menu) are stored per use`);

  // ── back to the margins: each cocktail's cost from its recipe
  await owner.getByRole('button', { name: /marjlara bakın/ }).click();
  await owner.locator('.pn-margins').waitFor();
  // an alcoholic cocktail with a 0% version (20% VAT on the original)
  const cocktail = start.find((i) => i.kind === 'cocktail' && i.recipe?.parts?.length && i.zero_price !== null);
  const expected = cocktail.recipe.parts.reduce((s, p) => s + (p.ml > 0 ? p.ml * 100 : 500), 0);
  const cRow = owner.locator('.pn-mrow[data-version="original"]', { hasText: cocktail.name.tr }).first();
  ok((await cRow.locator('.pn-mcost').textContent()).endsWith(tl(expected)), `${cocktail.name.tr} costs ${tl(expected)} (its recipe at ₺1/ml)`);
  const pour = (expected / (cocktail.price / 1.2)) * 100;
  ok((await cRow.locator('.pn-pour').textContent()).startsWith(`%${pour.toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}`), `its pour cost is the cost over the price without 20% VAT (${pour.toFixed(1)}%)`);
  ok((await cRow.locator('.pn-mprofit').textContent()).endsWith(tl(Math.round((cocktail.price / 1.2 - expected) / 100) * 100)), 'its profit is the price without VAT minus the cost');
  ok((await owner.locator('.pn-stat').nth(0).locator('strong').textContent()).startsWith('%'), 'the average pour cost appears');
  const servings = start.filter((i) => (i.kind ?? 'cocktail') !== 'cocktail' && i.details?.style !== 'atelier');
  const altRows = servings.filter((i) => i.details?.alt).length;
  ok((await owner.locator('.pn-stat').nth(2).locator('strong').textContent()) === String(servings.length + altRows), 'only the servings still miss their cost');
  ok((await owner.locator('.pn-stat').nth(2).textContent()).includes('porsiyon maliyetini aşağıda yazın'), 'and the summary points to them, not to the bottles');

  // ── a wine's serving cost: as much as its price, then its suggested price
  const wine = start.find((i) => i.kind === 'wine');
  const wRow = owner.locator('.pn-mrow[data-version="original"]', { hasText: wine.name.tr }).first();
  const servingCost = Math.round(wine.price / 2);
  await wRow.getByLabel(/porsiyon maliyeti/).fill(String(servingCost / 100));
  await wRow.getByRole('button', { name: 'Kaydet' }).click();
  await wRow.locator('.pn-msuggest .btn').waitFor();
  const { data: ic } = await api.from('item_costs').select('cost').eq('item_id', wine.id).single();
  ok(ic.cost === servingCost, `the serving cost is stored (${tl(servingCost)})`);
  const wineSuggest = suggest(servingCost, 22, 20);
  ok((await wRow.locator('.pn-msuggest .btn').textContent()) === `${tl(wineSuggest)} yap`, `and a price to reach 22% is suggested (${tl(wineSuggest)})`);
  ok((await wRow.getAttribute('data-health')) === 'high', 'the line is marked high');
  await shot(owner, 'marj-1280', true);
  await wRow.locator('.pn-msuggest .btn').click();
  await owner.locator('.pn-msg.ok', { hasText: '1 fiyat güncellendi' }).waitFor();
  ok((await api.from('menu_items').select('price').eq('id', wine.id).single()).data.price === wineSuggest, 'applying it changes the wine’s price');
  const { count: hist } = await api.from('price_history').select('*', { count: 'exact', head: true }).eq('item_id', wine.id);
  ok(hist >= 1, 'and the change is in the price history');

  // ── a lower target: apply every suggestion at once
  await owner.getByLabel('Hedef maliyet oranı').fill('12');
  await owner.getByRole('button', { name: 'Ayarları kaydet' }).click();
  // the save row goes once the saved settings are back (the button only changes its name while saving)
  await owner.locator('.pn-cost-settings .pn-row').waitFor({ state: 'detached' });
  await owner.locator('.pn-margins-head .btn').waitFor();
  ok((await api.from('venue_finance').select('target').eq('venue_id', venueId).single()).data.target === 12, 'the new target is stored');
  const over = await owner.locator('.pn-msuggest .btn').count();
  ok(over > 0 && (await owner.locator('.pn-margins-head .btn').textContent()) === `Önerilen ${over} fiyatı uygula`, `${over} lines are over 12%`);
  await owner.locator('.pn-margins-head .btn').click();
  await owner.locator('.pn-msg.ok', { hasText: `${over} fiyat güncellendi` }).waitFor();
  ok((await owner.locator('.pn-stat').nth(1).locator('strong').textContent()) === '0', 'every priced line is back under the target');
  const after = await items();
  const raised = after.filter((i) => { const s = start.find((x) => x.id === i.id); return s && (i.price !== s.price || i.zero_price !== s.zero_price); }).length;
  ok(raised > 0 && raised <= over, `${raised} lines got new prices`);
  await owner.reload();
  await owner.locator('.pn-margins').waitFor();
  ok((await owner.getByLabel('Hedef maliyet oranı').inputValue()) === '12', 'the target is still 12 after a reload');
  ok((await owner.locator('.pn-stat').nth(1).locator('strong').textContent()) === '0', 'and nothing is over it');

  // ── the editor shows the recipe's cost while it is written
  await owner.goto(`${BASE}/panel/${venueId}/icki/${cocktail.id}`);
  await owner.locator('.pn-costpeek').waitFor();
  const now = (await items()).find((i) => i.id === cocktail.id);
  const peek = await owner.locator('.pn-costpeek').textContent();
  ok(peek.includes(tl(expected)) && peek.includes('Orijinal') && peek.includes('Alkolsüz'), `the editor shows ${cocktail.name.tr}'s cost and its 0% version's`);
  const firstMl = owner.locator('.pn-part .pn-ml').first();
  const ml0 = Number(await firstMl.inputValue());
  await firstMl.fill(String(ml0 + 10));
  ok((await owner.locator('.pn-costpeek-line').first().textContent()).includes(tl(expected + 1000)), 'and follows the recipe as it changes (+10 ml = +₺10)');
  ok(now.price > 0, 'the editor reads the current price');

  // ── a phone
  const phone = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, storageState: await ctx.storageState() });
  const mp = await page(phone);
  await mp.goto(`${BASE}/panel/${venueId}?t=fiyat&v=marj`);
  await mp.locator('.pn-margins').waitFor();
  ok(await noSideways(mp), 'margins at 390 px: no sideways scroll');
  ok((await mp.locator('.pn-mrow .pn-mlabel').first().isVisible()), 'each figure carries its own label on a phone');
  await shot(mp, 'marj-390', true);
  await mp.getByRole('button', { name: 'Şişe fiyatları', exact: true }).click();
  await mp.locator('.pn-shelf').waitFor();
  await mp.getByRole('button', { name: /^Tümü/ }).click();
  ok(await noSideways(mp), 'bottle prices at 390 px: no sideways scroll');
  await mp.locator('.pn-shelf-row').first().getByLabel(/alış fiyatı/).fill('1200');
  ok(await mp.locator('.pn-v-actions').isVisible(), 'the save bar shows above the tabs');
  await shot(mp, 'sise-390');
  await mp.getByRole('button', { name: 'Vazgeç' }).click();
  ok((await mp.locator('.pn-v-actions').count()) === 0, 'Vazgeç drops the change');

  ok(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
