// The team tab and invitation links, through the real panel: the owner invites a barman, the barman opens the
// link signed out, opens an account with the invited address, comes back to the invitation and joins as staff
// (menu only); the owner sees them, promotes them; someone signed in with another address is told so.
// Needs local Supabase (CLAUDE.md) and a production build on :3200 pointed at it. Run:
//   SUPABASE_ANON_KEY=… node tests/e2e/team.cjs        (screenshots: SHOTS=<dir>)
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
const mail = (who) => `${who}.${run}@example.com`;
const PASS = 'garnish-test-123';
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

async function signIn(p, email) {
  await p.goto(`${BASE}/panel/giris`);
  await p.getByLabel('E-posta').fill(email);
  await p.getByLabel('Şifre').fill(PASS);
  await p.getByRole('button', { name: 'Giriş yap' }).click();
  await p.waitForURL(`${BASE}/panel`);
}

(async () => {
  // the owner and the bar exist already (made through Auth and create_venue, as the panel does)
  const api = createClient(URL, KEY, { auth: { persistSession: false } });
  await api.auth.signUp({ email: mail('owner'), password: PASS });
  const { data: venue, error } = await api.rpc('create_venue', { p_slug: `ekip-${run}`, p_name: 'The Blind Tiger', p_city: 'İstanbul', p_world: 'jazz' });
  if (error) throw error;
  await api.auth.signUp({ email: mail('stranger'), password: PASS });

  const b = await chromium.launch();
  const errors = [];
  const refused = [];
  const page = async (width) => {
    const ctx = await b.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, deviceScaleFactor: 1 });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    // a refused request shows up in the console as "Failed to load resource"; those are checked by address below
    p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
    p.on('response', (r) => r.status() >= 400 && refused.push(`${r.request().method()} ${new globalThis.URL(r.url()).pathname} ${r.status()}`));
    return p;
  };

  // ── the owner invites a barman
  const owner = await page(1280);
  await signIn(owner, mail('owner'));
  await owner.goto(`${BASE}/panel/${venue.id}?t=ekip`);
  await owner.locator('.pn-member').first().waitFor();
  ok(await owner.getByRole('button', { name: 'Ekip' }).count() === 1, 'the bar has an "Ekip" tab');
  ok((await owner.locator('.pn-member').first().textContent()).includes(mail('owner')), 'the owner is on the team');
  ok(await owner.locator('.pn-you').count() === 1, 'and marked as "Siz"');
  await owner.getByPlaceholder('barmen@ornek.com').fill(mail('barman'));
  await owner.getByRole('button', { name: 'Davet bağlantısı oluştur' }).click();
  const link = (await owner.locator('.pn-share .pn-url').textContent()).trim();
  ok(new RegExp(`^${BASE}/panel/davet/[0-9a-f]{64}$`).test(link), 'a private link is ready');
  ok((await owner.locator('.pn-share a', { hasText: 'WhatsApp' }).getAttribute('href')).startsWith('https://wa.me/?text='), 'it can go by WhatsApp');
  ok((await owner.locator('.pn-share a', { hasText: 'E-posta' }).getAttribute('href')).startsWith(`mailto:${mail('barman')}?`), 'or by email to the invited address');
  await owner.locator('.pn-share').getByRole('button', { name: 'Kopyala' }).click();
  ok(await owner.evaluate(() => navigator.clipboard.readText()) === link, 'or be copied');
  ok((await owner.locator('.pn-card', { hasText: 'Açık davetler' }).textContent()).includes(mail('barman')), 'the invitation waits under "Açık davetler"');
  await shot(owner, 'team-owner-1280');

  // ── the barman opens the link on a phone, signed out
  const barman = await page(390);
  await barman.goto(link);
  await barman.locator('.pn-invite-card h1').waitFor();
  ok((await barman.locator('.pn-invite-card h1').textContent()) === 'The Blind Tiger', 'the link shows the bar');
  ok((await barman.locator('.pn-invite-role').textContent()).includes('Personel'), 'and the role');
  ok(await barman.locator('.pn-invite-card[data-world="jazz"]').count() === 1, 'dressed in the bar’s world');
  await shot(barman, 'invite-signed-out-390');
  await barman.getByRole('link', { name: 'Hesap aç' }).click();
  await barman.waitForURL(/\/panel\/giris\?/);
  ok(await barman.waitForFunction((m) => document.querySelector('input[type=email]').value === m, mail('barman'), { timeout: 3000 }).then(() => true, () => false), 'the sign-up form has the invited address');
  ok(await barman.locator('.pn-seg button.on').textContent() === 'Hesap aç', 'and opens on "Hesap aç"');
  await barman.getByLabel('Şifre').fill(PASS);
  await barman.locator('form').getByRole('button', { name: 'Hesap aç' }).click();
  await barman.waitForURL(link);
  ok(true, 'after signing up they are back at the invitation');
  await barman.getByRole('button', { name: 'Daveti kabul et' }).click();
  await barman.waitForURL(`${BASE}/panel/${venue.id}`);
  await barman.locator('.pn-tabs').waitFor();
  const tabs = await barman.locator('.pn-tabs button').allTextContents();
  ok(tabs.length === 1 && tabs[0].includes('Menü'), 'they join as staff and see only the menu');
  ok(await barman.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on the phone');
  await barman.goto(link);
  await barman.getByRole('button', { name: 'Bara git' }).click();
  await barman.waitForURL(`${BASE}/panel/${venue.id}`);
  ok(true, 'the used link still takes them to the bar');

  // ── the owner sees them and promotes them
  await owner.reload();
  await owner.locator('.pn-member', { hasText: mail('barman') }).waitFor();
  ok(await owner.locator('.pn-card', { hasText: 'Açık davetler' }).count() === 0, 'the invitation is no longer open');
  await owner.getByLabel(`${mail('barman')} rolü`).selectOption('manager');
  await owner.locator('.pn-msg.ok').waitFor();
  ok((await owner.locator('.pn-member', { hasText: mail('barman') }).textContent()).includes('Yönetici'), 'the owner makes them a manager');
  await barman.reload();
  await barman.locator('.pn-tabs').waitFor();
  ok((await barman.locator('.pn-tabs button').count()) === 7, 'the manager now sees every tab, the team and analytics too');
  await barman.getByRole('button', { name: 'Ekip' }).click();
  await barman.locator('.pn-member').first().waitFor();
  ok(await barman.getByPlaceholder('barmen@ornek.com').count() === 0, 'managers see the team but cannot invite');
  ok(await barman.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'six tabs fit on a 390 px phone');
  await shot(barman, 'team-manager-390');

  // ── the last owner cannot leave
  owner.once('dialog', (d) => d.accept());
  await owner.locator('.pn-member', { hasText: mail('owner') }).getByRole('button', { name: 'Ayrıl' }).click();
  await owner.locator('.pn-msg.err').waitFor();
  ok((await owner.locator('.pn-msg.err').textContent()).includes('en az bir sahibi'), 'the last owner is told the bar needs an owner');

  // ── someone signed in with another address
  await owner.getByPlaceholder('barmen@ornek.com').fill(mail('second'));
  await owner.getByRole('button', { name: 'Davet bağlantısı oluştur' }).click();
  const link2 = (await owner.locator('.pn-share .pn-url').textContent()).trim();
  const stranger = await page(390);
  await signIn(stranger, mail('stranger'));
  await stranger.goto(link2);
  await stranger.locator('.pn-invite .pn-msg.err').waitFor();
  ok((await stranger.locator('.pn-invite .pn-msg.err').textContent()).includes(mail('second')), 'another account is told whom the invitation is for');
  ok(await stranger.getByRole('button', { name: 'Hesap değiştir' }).count() === 1, 'and offered to switch');
  ok(await stranger.locator('.pn-invite-card h1').getAttribute('lang') === 'en', 'the bar’s name keeps its own capitals in a caps-only world (no BLİND)');
  await shot(stranger, 'invite-wrong-account-390');

  // ── revoking
  await owner.locator('.pn-member', { hasText: mail('second') }).getByRole('button', { name: 'İptal et' }).click();
  await owner.locator('.pn-msg.ok', { hasText: 'iptal' }).waitFor();
  await stranger.goto(link2);
  await stranger.locator('.pn-empty h1').waitFor();
  ok((await stranger.locator('.pn-empty h1').textContent()) === 'Bu davet bulunamadı', 'a revoked link says it is gone');

  ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  ok(refused.length === 1 && refused[0] === 'DELETE /rest/v1/venue_members 400', `the only refused request is the last owner leaving${refused.length ? ' (' + refused.join(' | ') + ')' : ''}`);
  await b.close();
  console.log(fails ? `\n${fails} failed` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
