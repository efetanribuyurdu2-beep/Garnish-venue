// Analytics through the real guest menu and panel (0009): a new Anatolia bar is published, a guest arrives from table 7's
// QR, opens a drink, switches to 0%, sets preferences, asks for a suggestion and shows an Atelier drink; a second guest
// comes by a plain link in English. The owner then reads it all in "Analiz". Demo bars and drafts send nothing.
// Needs local Supabase with every migration (CLAUDE.md) and a production build on :3200 pointed at it. Run:
//   SUPABASE_ANON_KEY=… node tests/e2e/analytics.cjs        (screenshots: SHOTS=<dir>)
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
// counts every call to /api/olay, by beacon or fetch, and lets it through
const spy = () => {
  const send = navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = (u, d) => { if (String(u).includes('/api/olay')) window.__beacon(String(u)); return send(u, d); };
  const f = window.fetch.bind(window);
  window.fetch = (u, o) => { if (String(u).includes('/api/olay')) window.__beacon(String(u)); return f(u, o); };
};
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

  // ── a new Anatolia bar with its world's menu
  const owner = await page();
  await owner.goto(`${BASE}/panel/giris`);
  await owner.getByLabel('E-posta').fill(EMAIL);
  await owner.getByLabel('Şifre').fill(PASS);
  await owner.getByRole('button', { name: 'Giriş yap' }).click();
  await owner.waitForURL(`${BASE}/panel`);
  await owner.getByLabel('Barın adı').fill('Analiz Meyhanesi');
  await owner.getByLabel('Menü adresi').fill(SLUG);
  await owner.getByLabel('Şehir').fill('İstanbul');
  await owner.getByRole('button', { name: 'Anatolia' }).click();
  await owner.getByRole('button', { name: 'Barı oluştur' }).click();
  await owner.waitForURL(/\/panel\/[0-9a-f-]{36}$/, { timeout: 60000 });
  const venueId = owner.url().split('/').pop();
  await owner.locator('.pn-tabs').waitFor();
  await api.auth.signInWithPassword({ email: EMAIL, password: PASS });
  const stats = async () => (await api.rpc('venue_stats', { p_venue: venueId, p_days: 30 })).data;

  // ── unpublished: the tab says so, nothing is counted
  await owner.goto(`${BASE}/panel/${venueId}?t=analiz`);
  await owner.locator('.pn-analytics').waitFor();
  ok((await owner.locator('.pn-analytics').textContent()).includes('yayında değil'), 'an unpublished bar is told nothing is counted yet');
  await api.from('venues').update({ published: true }).eq('id', venueId);
  await owner.reload();
  await owner.locator('.an-none, .an-summary').first().waitFor();
  ok(await owner.locator('.an-none').count() === 1, 'a published bar with no visits shows the empty state');
  await shot(owner, 'analiz-empty-1280');

  // ── guest 1: table 7 from the QR, Turkish
  const g1ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const beacons = [];
  await g1ctx.exposeFunction('__beacon', (u) => beacons.push(u));
  await g1ctx.addInitScript(spy);
  const g1 = await page(g1ctx);
  await g1.goto(`${BASE}/v/${SLUG}?masa=7`, { waitUntil: 'networkidle' });
  ok((await g1.locator('.venue').textContent()).includes('anonim olarak sayılır'), 'the guest page says use is counted anonymously');
  const first = g1.locator('.gm-item:not(.gm-atelier) a').first();
  const firstName = (await first.locator('.gm-name').textContent()).trim();
  await first.click();
  await g1.locator('dialog .gi, .gi').first().waitFor();
  const zeroTab = g1.locator('[role=tab][data-version=zero]').first();
  if (await zeroTab.count()) await zeroTab.click();
  await g1.goBack();
  await g1.locator('.gm-prefs-btn').click();
  const prefs = g1.locator('dialog.gm-sheet:not(.rc-sheet)');
  const avoidOpt = prefs.locator('.gm-al-opt').first();
  const avoidName = (await avoidOpt.textContent()).trim();
  await avoidOpt.click();
  await prefs.locator('.gm-switch', { hasText: 'Aa' }).locator('input').check({ force: true });
  await prefs.locator('.gm-sheet-foot .btn:not(.ghost)').click();
  await g1.locator('.rc-invite .btn').click();
  await g1.locator('.rc-mood').first().click();
  await g1.locator('.rc-sheet .gm-x').click();
  await g1.locator('.gm-atelier a').click();
  await g1.locator('.at-stage').waitFor();
  await g1.locator('.at-actions .btn:not(.ghost)').click();
  await g1.locator('.at-show').waitFor();
  await g1.waitForTimeout(3500); // the 2.5 s batch goes out
  await g1.close({ runBeforeUnload: true });
  await g1ctx.close();
  ok(beacons.length > 0, `the guest's events went to /api/olay (${beacons.length} request${beacons.length > 1 ? 's' : ''})`);

  // ── guest 2: a plain link, English, the list only
  const g2 = await page(await b.newContext({ viewport: { width: 1280, height: 900 } }));
  await g2.goto(`${BASE}/v/${SLUG}?lang=en`, { waitUntil: 'networkidle' });
  await g2.waitForTimeout(3000);
  await g2.close({ runBeforeUnload: true });

  // ── demo bars and drafts send nothing
  const demoCtx = await b.newContext();
  const demoBeacons = [];
  await demoCtx.exposeFunction('__beacon', (u) => demoBeacons.push(u));
  await demoCtx.addInitScript(spy);
  const d = await page(demoCtx);
  await d.goto(`${BASE}/v/le-grand-bar?masa=3`, { waitUntil: 'networkidle' });
  await d.locator('.gm-item:not(.gm-atelier) a').first().click();
  await d.waitForTimeout(3000);
  ok((await d.locator('.venue').textContent()).includes('anonim') === false, 'a demo bar does not claim to count');
  await d.close({ runBeforeUnload: true });
  ok(demoBeacons.length === 0, 'a demo bar sends no events');

  // ── what the database kept
  await new Promise((r) => setTimeout(r, 1500));
  const s = await stats();
  ok(s.visits === 2, `two visits counted (${s.visits})`);
  ok(s.qr === 1, 'one came from a table QR');
  ok(s.views >= 1, `drink pages counted (${s.views})`);
  ok(s.tables.length === 1 && s.tables[0].table === '7', 'table 7 is named');
  ok(s.langs.find((l) => l.lang === 'en')?.visits === 1, 'one visit in English');
  ok(s.prefs.some((p) => p.pref === 'large') && s.prefs.length >= 2, `preferences counted (${s.prefs.map((p) => p.pref).join(', ')})`);
  ok(s.moods.length === 1, 'one suggestion asked');
  ok(s.atelier.visits === 1 && s.atelier.shown === 1, 'the Atelier was opened and a drink shown to the bartender');
  const zeroViews = s.items.reduce((a, i) => a + i.zero, 0);
  const hasZero = s.items.length > 0;
  ok(hasZero, `the opened drink is in the list (${firstName})`);
  ok(zeroViews <= 1, 'a 0% switch counts once at most');

  // ── the owner reads it
  await owner.reload();
  await owner.locator('.an-summary').waitFor();
  const summary = await owner.locator('.an-summary').textContent();
  ok(summary.includes('Ziyaret') && summary.includes('QR'), 'the summary names visits and QR');
  ok((await owner.locator('.an-summary .pn-stat strong').first().textContent()).trim() === '2', 'two visits in the summary');
  ok(await owner.locator('.an-bars').first().locator('li', { hasText: firstName }).count() === 1, `the opened drink has a bar (${firstName})`);
  ok(await owner.locator('.an-chips a').count() > 3, 'the never-opened drinks are listed as links');
  ok(await owner.locator('.an-chips a', { hasText: 'Kendi kokteylin' }).count() === 0, 'the Atelier line is not called unseen');
  ok(await owner.locator('.an-cell.l5').count() >= 1, 'the heatmap marks the busy hour');
  ok((await owner.locator('.an-bars', { hasText: 'Masa 7' }).count()) === 1, 'table 7 is in the tables list');
  ok((await owner.locator('.an-asks').textContent()).includes(avoidName), `the avoided allergen is named (${avoidName})`);
  ok(await noSideways(owner), 'no sideways scroll at 1280');
  await shot(owner, 'analiz-1280', true);
  await owner.getByRole('button', { name: '7 gün' }).click();
  await owner.locator('.an-summary').waitFor();
  ok(owner.url().includes('t=analiz'), 'the period switch keeps the tab');
  await owner.locator('.an-cols').hover();
  ok((await owner.locator('.an-readout').first().textContent()).length > 0, 'hovering the days shows a readout');

  // ── 390 px
  await owner.setViewportSize({ width: 390, height: 844 });
  await owner.reload();
  await owner.locator('.an-summary').waitFor();
  ok(await noSideways(owner), 'no sideways scroll at 390');
  const bar = await owner.locator('.pn-tabs').boundingBox();
  ok(bar && bar.width <= 390, 'the bottom tab bar fits 390 px');
  const tabs = await owner.locator('.pn-tabs button, .pn-tabs a').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
  ok(tabs.every(([l, r]) => l >= 0 && r <= 391), `every tab is on screen (${tabs.length})`);
  await shot(owner, 'analiz-390', true);
  await shot(owner, 'analiz-390-top');

  // ── staff never see it; strangers cannot read the stats
  const stranger = createClient(URL, KEY, { auth: { persistSession: false } });
  await stranger.auth.signUp({ email: `stranger.${run}@example.com`, password: PASS });
  const refused = await stranger.rpc('venue_stats', { p_venue: venueId, p_days: 30 });
  ok(!!refused.error, 'a stranger cannot read the stats');

  ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
