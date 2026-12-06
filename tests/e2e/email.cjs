// Email through the real panel. (1) A forgotten password: "Şifremi unuttum" → the Turkish email Supabase sends
// with our template (read from local Mailpit) → its link opened on another device → a new password → the old one
// no longer works → the link is spent. (2) An invitation sent by email: a fake Resend server receives what the
// panel's server would send (the bar's world, the invited address, the link, the idempotency key); strangers,
// guests and bad tokens are refused.
// Needs local Supabase with the templates (supabase/config.toml, CLAUDE.md) and a production build on :3200 started with
//   RESEND_API_KEY=re_test EMAIL_FROM="Garnish Venue <panel@garnish.test>" RESEND_API_URL=http://127.0.0.1:4010/emails
// Run: SUPABASE_ANON_KEY=… node tests/e2e/email.cjs        (screenshots: SHOTS=<dir>)
const http = require('node:http');
const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');

const BASE = 'http://localhost:3200';
const URL_ = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const KEY = process.env.SUPABASE_ANON_KEY;
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54334';
const SHOTS = process.env.SHOTS;
if (!KEY) throw new Error('set SUPABASE_ANON_KEY');
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}`); if (!c) fails++; };
const run = Date.now().toString(36);
const PASS = 'garnish-test-123';
const NEWPASS = 'yeni-sifre-456';
const OWNER = `sahip.${run}@example.com`;
const GUEST = `barmen.${run}@example.com`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const unamp = (s) => s.replace(/&amp;/g, '&');

async function mailTo(addr, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${addr}`)}`).then((x) => x.json());
    if (r.messages?.length) return fetch(`${MAILPIT}/api/v1/message/${r.messages[0].ID}`).then((x) => x.json());
    await sleep(250);
  }
  return null;
}

// a stand-in for api.resend.com: records each request
const sent = [];
const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    sent.push({ path: req.url, headers: req.headers, body: JSON.parse(body || '{}') });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: `fake-${sent.length}` }));
  });
});

(async () => {
  await new Promise((r) => fake.listen(4010, '127.0.0.1', r));
  const api = createClient(URL_, KEY, { auth: { persistSession: false } });
  await api.auth.signUp({ email: OWNER, password: PASS });

  const b = await chromium.launch();
  const errors = [];
  const page = async (opts = {}) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, ...opts });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    return p;
  };
  const letter = async (html, name) => {
    if (!SHOTS) return;
    for (const [w, h] of [[1280, 900], [390, 844]]) {
      const p = await page({ viewport: { width: w, height: h } });
      await p.setContent(html, { waitUntil: 'load' });
      await p.screenshot({ path: `${SHOTS}/${name}-${w}.png`, fullPage: true });
      await p.context().close();
    }
  };

  // ── 1. a forgotten password
  const desk = await page();
  await desk.goto(`${BASE}/panel/giris`);
  await desk.getByRole('button', { name: 'Şifremi unuttum' }).click();
  ok((await desk.locator('h1').textContent()) === 'Şifrenizi yenileyin.', 'the sign-in page turns into a reset form');
  ok((await desk.getByLabel('Şifre').count()) === 0, 'which asks only for the address');
  await desk.getByLabel('E-posta').fill(OWNER);
  await desk.getByRole('button', { name: 'Bağlantıyı gönder' }).click();
  await desk.locator('.pn-msg.ok').waitFor();
  ok((await desk.locator('.pn-msg.ok').textContent()).includes('varsa'), 'it does not say whether the address has an account');
  const m = await mailTo(OWNER);
  ok(m !== null, 'Supabase sends the email');
  ok(m.Subject === 'Garnish Venue · Şifrenizi yenileyin', `in Turkish, with our subject (${m.Subject})`);
  ok(m.HTML.includes('Yeni şifre belirle') && m.HTML.includes('#c9a961'), 'on the panel’s paper, with our button');
  ok(m.Text.length > 0 || m.HTML.length > 0, 'it has a body');
  const href = unamp(m.HTML.match(/href="(http[^"]*\/panel\/dogrula[^"]*)"/)?.[1] ?? '');
  ok(/^http:\/\/127\.0\.0\.1:3200\/panel\/dogrula\?token_hash=(pkce_)?[0-9a-f]{20,}&type=recovery&next=\/panel\/sifre$/.test(href), 'its link carries a token hash to /panel/dogrula');
  await letter(m.HTML, 'mail-recovery');

  // the link opened on another device (no state from the browser that asked)
  const phone = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phone.goto(href);
  await phone.waitForURL(/\/panel\/sifre$/);
  await phone.locator('h1', { hasText: 'Yeni şifrenizi belirleyin.' }).waitFor();
  ok((await phone.locator('.pn-sub').textContent()).includes(OWNER), 'the link signs in and opens the new-password page, on another device');
  await phone.getByLabel('Yeni şifre', { exact: true }).fill(NEWPASS);
  await phone.getByLabel('Yeni şifre (tekrar)').fill('baska-bir-sey');
  ok((await phone.locator('.pn-bad', { hasText: 'İki şifre aynı değil' }).count()) === 1 && (await phone.getByRole('button', { name: 'Şifreyi kaydet' }).isDisabled()), 'two different passwords are refused before sending');
  await phone.getByLabel('Yeni şifre (tekrar)').fill(NEWPASS);
  if (SHOTS) await phone.screenshot({ path: `${SHOTS}/sifre-390.png` });
  await phone.getByRole('button', { name: 'Şifreyi kaydet' }).click();
  await phone.locator('h1', { hasText: 'Şifreniz değişti.' }).waitFor();
  await phone.waitForURL(`${BASE.replace('localhost', '127.0.0.1')}/panel`, { timeout: 10000 });
  ok(true, 'the password is saved and the panel opens');

  const oldTry = await createClient(URL_, KEY, { auth: { persistSession: false } }).auth.signInWithPassword({ email: OWNER, password: PASS });
  ok(oldTry.error !== null, 'the old password no longer works');
  const newTry = await api.auth.signInWithPassword({ email: OWNER, password: NEWPASS });
  ok(newTry.error === null, 'the new one does');

  const again = await page();
  await again.goto(href);
  await again.locator('h1', { hasText: 'Bu bağlantı artık geçerli değil.' }).waitFor();
  ok(true, 'the same link a second time says it is spent');
  await again.getByRole('link', { name: 'Yeni bağlantı iste' }).click();
  await again.locator('h1', { hasText: 'Şifrenizi yenileyin.' }).waitFor();
  ok(true, 'and leads back to the reset form');
  await again.goto(`${BASE}/panel/dogrula?token_hash=deadbeef&type=recovery&next=/panel/sifre`);
  await again.locator('h1', { hasText: 'Bu bağlantı artık geçerli değil.' }).waitFor();
  ok(true, 'a made-up token is refused');
  await again.goto(`${BASE}/panel/sifre`);
  await again.locator('a', { hasText: 'Yeni bağlantı iste' }).waitFor();
  ok(true, 'the new-password page signed out offers a link instead of a form');

  // ── 2. an invitation by email
  const { data: venue } = await api.rpc('create_venue', { p_slug: `cave-${run}`, p_name: 'La Cave Kadıköy', p_city: 'İstanbul', p_world: 'riviera' });
  const owner = await page();
  await owner.goto(`${BASE}/panel/giris`);
  await owner.getByLabel('E-posta').fill(OWNER);
  await owner.getByLabel('Şifre').fill(NEWPASS);
  await owner.getByRole('button', { name: 'Giriş yap' }).click();
  await owner.waitForURL(`${BASE}/panel`);
  ok((await owner.locator('.pn-who a', { hasText: 'Şifre' }).count()) === 1, 'the header offers a password change to signed-in members');
  await owner.goto(`${BASE}/panel/${venue.id}?t=ekip`);
  await owner.getByRole('button', { name: 'Davet gönder' }).waitFor();
  ok((await owner.locator('.pn-hint', { hasText: 'barınızın dünyasında bir e-postayla' }).count()) === 1, 'with email on, the team tab says the invitation goes by email');
  await owner.getByLabel('E-posta').fill(GUEST);
  await owner.getByRole('button', { name: 'Davet gönder' }).click();
  await owner.locator('.pn-share-title', { hasText: 'Davet e-postası gönderildi' }).waitFor();
  ok(sent.length === 1, 'one email goes to Resend');
  const s1 = sent[0];
  ok(s1.path === '/emails' && s1.headers.authorization === 'Bearer re_test', 'with the API key');
  ok(/^invite-[0-9a-f]{64}-\d+$/.test(s1.headers['idempotency-key'] ?? ''), 'and an idempotency key per invitation and 10 minutes');
  ok(JSON.stringify(s1.body.to) === JSON.stringify([GUEST]) && s1.body.from === 'Garnish Venue <panel@garnish.test>', 'to the invited address, from the configured sender');
  ok(s1.body.reply_to === OWNER, 'replies go to the owner');
  ok(s1.body.subject === 'La Cave Kadıköy · Ekibe davet', `the subject names the bar (${s1.body.subject})`);
  const link = s1.body.text.match(/Daveti aç: (\S+)/)?.[1] ?? '';
  ok(/^http:\/\/localhost:3200\/panel\/davet\/[0-9a-f]{64}$/.test(link) && s1.body.html.includes(`href="${link}"`), 'the link to the invitation, in the HTML and the text');
  ok(s1.body.html.includes('#221914') && s1.body.html.includes('Aboreto'), 'the letter wears Riviera');
  ok(s1.body.html.includes('lang="tr"') && s1.body.html.includes('La Cave Kadıköy') && s1.body.html.includes('personel olarak'), 'it says who and as what');
  await letter(s1.body.html, 'mail-invite');
  ok((await owner.locator('.pn-share .pn-url').textContent()) === link, 'the link stays on screen to share by hand too');
  await owner.getByRole('button', { name: 'E-postayı yeniden gönder' }).click();
  await owner.waitForFunction(() => !document.querySelector('.pn-share button[disabled]'));
  ok(sent.length === 2 && sent[1].headers['idempotency-key'] === s1.headers['idempotency-key'], 'sending again within 10 minutes reuses the key (Resend sends it once)');
  if (SHOTS) await owner.screenshot({ path: `${SHOTS}/ekip-mail-1280.png` });

  const token = link.split('/').pop();
  const post = (auth, body) => fetch(`${BASE}/api/davet-epostasi`, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify(body) });
  ok((await fetch(`${BASE}/api/davet-epostasi`).then((r) => r.json())).configured === true, 'the server says email is on');
  ok((await post(null, { token })).status === 401, 'a guest cannot have it sent');
  const stranger = createClient(URL_, KEY, { auth: { persistSession: false } });
  const { data: st } = await stranger.auth.signUp({ email: `yabanci.${run}@example.com`, password: PASS });
  ok((await post(st.session.access_token, { token })).status === 403, 'nor can someone who is not the bar’s owner');
  ok((await post(newTry.data.session.access_token, { token: 'x'.repeat(64) })).status === 400, 'a malformed token is refused');
  ok((await post(newTry.data.session.access_token, { token: 'a'.repeat(64) })).status === 403, 'an unknown one too');
  ok(sent.length === 2, 'none of those reached Resend');

  // the invitation from the email opens as before
  const guest = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await guest.goto(link);
  await guest.locator('text=La Cave Kadıköy').first().waitFor();
  ok(true, 'the emailed link opens the invitation');

  ok(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await b.close();
  fake.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
