// The compliance layer in the database (0007): who may confirm a line's ingredients and allergens, which changes
// drop a confirmation (and which do not), that the record stays, and how the printed list's changes are told.
// Also checks that the panel's contentText() (src/lib/compliance.ts) builds what item_content() hashes.
// Runs against a local Supabase with every migration applied (see CLAUDE.md), with real users signed up through Auth.
// Run: SUPABASE_ANON_KEY=… node --import ./tests/support/alias.mjs tests/e2e/compliance-db.mjs
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { contentText, isStale, shownOf, staleSummary } from '../../src/lib/compliance.ts';
import { itemFrom } from '../../src/lib/supabase/rows.ts';

const URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const KEY = process.env.SUPABASE_ANON_KEY;
const DB = process.env.DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
if (!KEY) throw new Error('set SUPABASE_ANON_KEY');

let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}`); if (!c) fails++; };
const run = Date.now().toString(36);
const mail = (who) => `${who}.${run}@example.com`;
const sql = (q) => execFileSync('psql', [DB, '-tAc', q], { encoding: 'utf8' }).trim();
const client = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
async function user(who) {
  const c = client();
  const { error } = await c.auth.signUp({ email: mail(who), password: 'garnish-test-123' });
  if (error) throw error;
  return c;
}
const errOf = (r) => r.error?.message ?? '';
const md5 = (s) => createHash('md5').update(s).digest('hex');

// ── a bar: a Negroni, a wine, a meze
const owner = await user('owner');
const { data: venue, error: ve } = await owner.rpc('create_venue', { p_slug: `uyum-${run}`, p_name: 'Uyum Bar', p_city: 'İstanbul', p_world: 'anatolia' });
if (ve) throw ve;
const { data: section } = await owner.from('menu_sections').insert({ venue_id: venue.id, title: { tr: 'Menü', en: 'Menu' }, position: 0 }).select().single();
const negroniRecipe = { parts: [{ id: 'gin', ml: 30 }, { id: 'campari', ml: 30 }, { id: 'sweet-vermouth', ml: 30 }], method: 'stir', glass: 'rocks', ice: 'big', garnish: 'orange-twist' };
const insert = async (row) => {
  const r = await owner.from('menu_items').insert({ venue_id: venue.id, section_id: section.id, ...row }).select().single();
  if (r.error) throw r.error;
  return r.data;
};
const negroni = await insert({ slug: 'negroni', name: { tr: 'Negroni', en: 'Negroni' }, price: 76000, recipe: negroniRecipe, position: 0, checked_at: new Date().toISOString() });
const wine = await insert({ slug: 'kalecik', name: { tr: 'Kalecik Karası', en: 'Kalecik Karası' }, description: { tr: 'Kırmızı, ipeksi', en: '' }, kind: 'wine', recipe: null, details: { style: 'red', origin: { tr: 'Ankara', en: 'Ankara' } }, extra_allergens: ['sulphites'], price: 52000, position: 1 });
const meze = await insert({ slug: 'haydari', name: { tr: 'Haydari', en: 'Haydari' }, description: { tr: 'Süzme yoğurt, nane, sarımsak', en: 'Strained yoghurt, mint, garlic' }, kind: 'food', recipe: null, extra_allergens: ['milk'], price: 30000, position: 2 });
const read = async (id) => (await owner.from('menu_items').select('*').eq('id', id).single()).data;
const checked = async (id) => (await read(id)).checked_at;

ok(negroni.checked_at === null, 'a new line starts unconfirmed, even if the panel sends a date');
await owner.from('menu_items').update({ checked_at: new Date().toISOString() }).eq('id', negroni.id);
ok((await checked(negroni.id)) === null, 'and nobody can mark it confirmed by writing the column');

// ── the panel's text and the database's fingerprint agree
for (const row of [negroni, wine, meze]) {
  const db = sql(`select public.item_content(i) from menu_items i where id = '${row.id}'`);
  ok(md5(contentText(itemFrom(row))) === db, `contentText() is what item_content() hashes (${row.slug})`);
}
const dup = { ...itemFrom(negroni), recipe: { ...negroniRecipe, parts: [...negroniRecipe.parts].reverse().concat([{ id: 'gin', ml: 10 }]) } };
ok(contentText(dup) === contentText(itemFrom(negroni)), 'the order and measures of the bottles do not matter, only which ones');

// ── who may confirm
const manager = await user('manager');
const staff = await user('staff');
const stranger = await user('stranger');
sql(`insert into venue_members (venue_id, user_id, role) select '${venue.id}', id, 'manager' from auth.users where email = '${mail('manager')}'`);
sql(`insert into venue_members (venue_id, user_id, role) select '${venue.id}', id, 'staff' from auth.users where email = '${mail('staff')}'`);
const check = (c, rows) => c.rpc('verify_items', { p_venue: venue.id, p_checks: rows.map((r) => ({ item: r.id, shown: shownOf(itemFrom(r)) })) });
ok(errOf(await check(staff, [negroni])).includes('not allowed'), 'staff cannot confirm');
ok(errOf(await check(stranger, [negroni])).includes('not allowed'), 'nor can someone from another bar');
ok(errOf(await client().rpc('verify_items', { p_venue: venue.id, p_checks: [] })) !== '', 'nor a guest');

const first = await check(owner, [negroni, wine]);
ok(first.data === 2, 'the owner confirms two lines at once');
ok((await checked(negroni.id)) && (await checked(wine.id)) && !(await checked(meze.id)), 'those two carry the date, the third does not');
const log = (await owner.from('item_checks').select('*').eq('venue_id', venue.id)).data ?? [];
const ownerId = sql(`select id from auth.users where email = '${mail('owner')}'`);
ok(log.length === 2 && log.every((r) => r.checked_by === ownerId), 'the record says who confirmed');
const negLog = log.find((r) => r.item_id === negroni.id);
ok(negLog?.shown?.inside === 'Cin, Campari, Tatlı vermut' || negLog?.shown?.inside?.split(', ').length === 3, `and what they saw: ${negLog?.shown?.inside}`);
ok(negLog?.shown?.allergens?.includes('sulphites'), 'including the allergens');
ok((await check(manager, [meze])).data === 1, 'a manager can confirm too');
const other = await (await user('elsewhere')).rpc('create_venue', { p_slug: `baska-${run}`, p_name: 'Başka', p_city: 'İzmir', p_world: 'riviera' });
ok((await owner.rpc('verify_items', { p_venue: other.data.id, p_checks: [{ item: negroni.id }] })).error, 'a line cannot be confirmed through another bar');
ok((await owner.rpc('verify_items', { p_venue: venue.id, p_checks: { item: negroni.id } })).error, 'the checks must be a list');

// ── the record stays
ok((await owner.from('item_checks').insert({ item_id: negroni.id, venue_id: venue.id, content: 'x' })).error, 'nobody writes the record directly');
await owner.from('item_checks').delete().eq('venue_id', venue.id);
await owner.from('item_checks').update({ checked_at: '2020-01-01' }).eq('venue_id', venue.id);
const after = (await owner.from('item_checks').select('checked_at').eq('venue_id', venue.id)).data ?? [];
ok(after.length === 3 && after.every((r) => r.checked_at > '2026'), 'nor deletes or back-dates it');
ok(((await stranger.from('item_checks').select('*').eq('venue_id', venue.id)).data ?? []).length === 0, 'other bars cannot read it');

// ── what keeps a confirmation, what drops it
const keeps = async (patch, label, id = negroni.id) => {
  await owner.from('menu_items').update(patch).eq('id', id);
  ok(Boolean(await checked(id)), `${label} keeps the confirmation`);
};
const drops = async (patch, label, id = negroni.id) => {
  await owner.from('menu_items').update(patch).eq('id', id);
  ok((await checked(id)) === null, `${label} drops it`);
  await check(owner, [await read(id)]);
};
await keeps({ price: 80000 }, 'a new price');
await keeps({ name: { tr: 'Negroni', en: 'The Negroni' }, story: { tr: 'Floransa, 1919', en: 'Florence, 1919' }, position: 4, featured: true }, 'a name, a story, the order, the star');
await keeps({ recipe: { ...negroniRecipe, method: 'build', parts: negroniRecipe.parts.map((p) => ({ ...p, ml: 25 })) } }, 'new measures or method');
const s = await staff.rpc('set_item_available', { item: negroni.id, is_available: false });
ok(!s.error && Boolean(await checked(negroni.id)), 'staff marking it sold out keeps it');
await staff.rpc('set_item_available', { item: negroni.id, is_available: true });
await drops({ recipe: { ...negroniRecipe, parts: [...negroniRecipe.parts, { id: 'orange-bitters', ml: 1 }] } }, 'another bottle in the recipe');
await drops({ recipe: { ...negroniRecipe, garnish: 'lemon-twist' } }, 'another garnish');
await drops({ zero_price: 45000 }, 'offering a 0% version');
await drops({ extra_allergens: ['nuts'] }, 'a declared allergen');
await drops({ description: { tr: 'Kırmızı, ipeksi, kiraz', en: '' } }, 'a wine’s description (its contents on the list)', wine.id);
await drops({ details: { style: 'red', origin: { tr: 'Kalecik, Ankara', en: 'Kalecik, Ankara' } } }, 'its origin', wine.id);
await keeps({ details: { style: 'red', origin: { tr: 'Kalecik, Ankara', en: 'Kalecik, Ankara' }, serving: { tr: 'Kadeh', en: 'Glass' } } }, 'its serving', wine.id);
await keeps({ description: { tr: 'Kırmızıya eşlik eder', en: 'Goes with red' } }, 'a cocktail’s menu line');
ok(((await owner.from('item_checks').select('id').eq('item_id', negroni.id)).data ?? []).length >= 5, 'each new confirmation is a new record');

// ── guests see the date on a published menu
await owner.from('venues').update({ published: true }).eq('id', venue.id);
const guest = (await client().from('menu_items').select('slug, checked_at').eq('venue_id', venue.id)).data ?? [];
ok(guest.length === 3 && guest.every((r) => r.checked_at), 'guests read when each line was confirmed');
ok(((await client().from('item_checks').select('*').eq('venue_id', venue.id)).data ?? []).length === 0, 'but not who confirmed it');

// ── the printed list
const status = async (c = owner) => (await c.rpc('print_status', { p_venue: venue.id })).data;
ok((await status()).last === null, 'before any print the panel knows the list was never printed');
ok(errOf(await client().rpc('record_print', { p_venue: venue.id })) !== '', 'a guest printing the list records nothing');
ok(errOf(await stranger.rpc('record_print', { p_venue: venue.id })).includes('not allowed'), 'nor does someone from another bar');
const p1 = await staff.rpc('record_print', { p_venue: venue.id, p_lang: 'tr', p_paper: 'light' });
ok(!p1.error && p1.data, 'staff print the list (they often do)');
let st = await status();
ok(st.last?.by === mail('staff') && st.last.paper === 'light' && st.changes.length === 0, 'the panel knows who printed it, how, and that nothing changed since');
ok(!isStale(st), 'so the list is current');
ok(errOf(await stranger.rpc('print_status', { p_venue: venue.id })).includes('not allowed'), 'other bars cannot ask');
await staff.rpc('record_print', { p_venue: venue.id, p_lang: 'tr', p_paper: 'light' });
ok(sql(`select count(*) from print_runs where venue_id = '${venue.id}'`) === '1', 'printing the same list again right away is one print');

await owner.from('menu_items').update({ price: 84000 }).eq('id', negroni.id);
await owner.from('menu_items').update({ zero_price: 48000 }).eq('id', negroni.id);
await owner.from('menu_items').update({ name: { tr: 'Kalecik Karası 2021', en: 'Kalecik Karası 2021' }, description: { tr: 'Kırmızı, ipeksi, vişne', en: '' } }).eq('id', wine.id);
await owner.from('menu_items').update({ extra_allergens: ['milk', 'sesame'] }).eq('id', meze.id);
await staff.rpc('set_item_available', { item: meze.id, is_available: false });
const fresh = await insert({ slug: 'paloma', name: { tr: 'Paloma', en: 'Paloma' }, price: 64000, recipe: { parts: [{ id: 'tequila', ml: 50 }, { id: 'grapefruit', ml: 60 }, { id: 'soda', ml: 60 }], method: 'build', glass: 'highball', ice: 'cube', garnish: 'none' }, position: 5 });
st = await status();
const by = (k) => st.changes.filter((c) => c.kind === k);
ok(by('price').length === 1 && by('price')[0].from === 80000 && by('price')[0].to === 84000, 'a new price is told, from and to');
ok(by('zero').length === 1 && by('zero')[0].from === 45000 && by('zero')[0].to === 48000, 'so is a new 0% price');
ok(by('content').length === 1 && by('content')[0].item === wine.id && by('name')[0]?.item === wine.id, 'a changed content and a new name too (a new 0% price alone is not new content)');
ok(by('new').length === 1 && by('new')[0].item === fresh.id && by('new')[0].to === 64000, 'a drink added since is not on the list');
ok(by('gone').length === 1 && by('gone')[0].item === meze.id, 'a line sold out since is noted');
ok(isStale(st), 'the list at the door is out of date');
ok(staleSummary(st) === '1 satır listede yok, 1 fiyat değişti, 1 alkolsüz fiyatı değişti, 1 satırın içeriği değişti ve 1 ad değişti', `in one line: ${staleSummary(st)}`);

await owner.rpc('record_print', { p_venue: venue.id, p_lang: 'en', p_paper: 'world' });
st = await status();
ok(st.changes.length === 0 && st.last.lang === 'en' && st.last.by === mail('owner'), 'printing again makes it current');
await owner.rpc('record_print', { p_venue: venue.id, p_paper: 'elsewhere' });
ok((await status()).last.paper === 'elsewhere', 'a list printed elsewhere can be marked from the panel');
ok((await owner.from('print_runs').insert({ venue_id: venue.id })).error, 'nobody writes the print record directly');
ok(((await client().from('print_runs').select('*').eq('venue_id', venue.id)).data ?? []).length === 0, 'guests cannot read it');
ok(errOf(await owner.rpc('print_lines', { p_venue: venue.id })) !== '', 'the helper behind it is not callable');

// ── deleting the bar deletes its records
await owner.from('venues').delete().eq('id', venue.id);
ok(sql(`select (select count(*) from item_checks where venue_id = '${venue.id}') + (select count(*) from print_runs where venue_id = '${venue.id}')`) === '0', 'deleting the bar deletes its records');

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
