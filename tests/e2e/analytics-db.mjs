// Menu analytics in the database (0009): guests' pages write anonymous events through log_events() only,
// for published bars only, within limits; owners and managers read the numbers through venue_stats();
// staff, other bars and guests read nothing.
// Runs against a local Supabase with every migration applied (see CLAUDE.md), with real users signed up through Auth.
// Run: SUPABASE_ANON_KEY=… node tests/e2e/analytics-db.mjs
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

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
const uid = (who) => sql(`select id from auth.users where email = '${mail(who)}'`);

const owner = await user('owner');
const SLUG = `analiz-${run}`;
const { data: venue, error: ve } = await owner.rpc('create_venue', { p_slug: SLUG, p_name: 'Analiz Bar', p_city: 'İstanbul', p_world: 'maison' });
if (ve) throw ve;
const { data: section } = await owner.from('menu_sections').insert({ venue_id: venue.id, title: { tr: 'Menü', en: 'Menu' }, position: 0 }).select().single();
const line = (slug, position) => ({ venue_id: venue.id, section_id: section.id, slug, name: { tr: slug, en: slug }, kind: 'wine', recipe: null, price: 50000, position });
const { data: items } = await owner.from('menu_items').insert([line('kalecik', 0), line('narince', 1), line('okuzgozu', 2)]).select();
const [kalecik, narince] = items;

const other = await user('other');
const { data: otherVenue } = await other.rpc('create_venue', { p_slug: `baska-${run}`, p_name: 'Başka Bar', p_city: 'İzmir', p_world: 'jazz' });
await other.from('venues').update({ published: true }).eq('id', otherVenue.id);
const { data: otherSection } = await other.from('menu_sections').insert({ venue_id: otherVenue.id, title: { tr: 'Menü', en: 'Menu' }, position: 0 }).select().single();
const { data: foreign } = await other.from('menu_items').insert({ venue_id: otherVenue.id, section_id: otherSection.id, slug: 'x', name: { tr: 'x', en: 'x' }, kind: 'wine', recipe: null, price: 1000, position: 0 }).select().single();

const guest = client();
const log = (visit, events, slug = SLUG) => guest.rpc('log_events', { p_slug: slug, p_visit: visit, p_events: events });
const count = () => Number(sql(`select count(*) from menu_events where venue_id = '${venue.id}'`));

// ── an unpublished bar counts nothing (its draft preview never sends, but a script might)
const early = await log(randomUUID(), [{ k: 'open', d: 'menu' }]);
ok(!early.error && early.data === 0 && count() === 0, 'an unpublished bar records nothing');
await owner.from('venues').update({ published: true }).eq('id', venue.id);

// ── a guest's visit
const a = randomUUID();
const r1 = await log(a, [
  { k: 'open', d: 'menu', s: 'qr', t: '7', l: 'tr' },
  { k: 'view', item: kalecik.id, t: '7', l: 'tr' },
  { k: 'view', item: kalecik.id, d: 'zero', t: '7', l: 'tr' },
  { k: 'prefs', d: 'zero', t: '7', l: 'tr' },
  { k: 'prefs', d: 'nuts', t: '7', l: 'tr' },
  { k: 'suggest', d: 'refreshing', t: '7', l: 'tr' },
  { k: 'open', d: 'atelier', s: 'qr', t: '7', l: 'tr' },
  { k: 'atelier', d: 'sour', t: '7', l: 'tr' },
]);
ok(!r1.error && r1.data === 8 && count() === 8, 'a guest (anonymous) records a visit: menu, drinks, preferences, a mood, the Atelier');
const b = randomUUID();
await log(b, [{ k: 'open', d: 'menu', s: 'link', l: 'en' }, { k: 'view', item: narince.id, l: 'en' }, { k: 'view', item: kalecik.id, l: 'en' }]);

// ── what does not fit is dropped, quietly
const c = randomUUID();
const r2 = await log(c, [
  { k: 'order', d: 'menu' },
  'text',
  { k: 'view', item: foreign.id },
  { k: 'open', d: 'Menu!', t: 'masa 12345', l: 'xx', s: 'mail' },
]);
ok(!r2.error && r2.data === 1, `unknown kinds, malformed rows and another bar's drink are dropped (${r2.data} of 4 kept)`);
const kept = sql(`select coalesce(item_id::text, '-') || '|' || coalesce(detail, '-') || '|' || coalesce(tbl, '-') || '|' || coalesce(lang, '-') || '|' || coalesce(src, '-') from menu_events where visit = '${c}' order by id`).split('\n');
ok(kept.length === 1 && kept[0] === '-|-|-|-|-', 'a bad detail, table, language or source is left empty');
ok((await log(c, { k: 'open' })).data === 0 && (await log(null, [{ k: 'open' }])).data === 0, 'a batch that is not a list, or no visit, records nothing');
ok((await log(randomUUID(), [{ k: 'open' }], 'yok-boyle-bir-bar')).data === 0, 'an unknown bar records nothing');

// ── limits: 30 a call, 400 a visit a day
const d = randomUUID();
const many = Array.from({ length: 50 }, () => ({ k: 'view', item: narince.id }));
ok((await log(d, many)).data === 30, 'at most 30 events a call');
for (let i = 0; i < 13; i++) await log(d, many);
ok(Number(sql(`select count(*) from menu_events where visit = '${d}'`)) === 400, 'at most 400 events a visit a day');
ok((await log(d, many)).data === 0, 'then the visit records nothing more');
sql(`delete from menu_events where visit = '${d}'`);

// ── nobody reads the rows themselves
const anonRead = await guest.from('menu_events').select('*').limit(1);
const ownerRead = await owner.from('menu_events').select('*').limit(1);
ok((anonRead.error || anonRead.data.length === 0) && (ownerRead.error || ownerRead.data.length === 0), 'nobody reads menu_events directly, not even the owner');
const anonWrite = await guest.from('menu_events').insert({ venue_id: venue.id, visit: randomUUID(), kind: 'open' });
ok(Boolean(anonWrite.error), 'and nobody writes it directly');

// ── the numbers
// an evening visit at 21:30 Istanbul time, 3 days ago, through table 3
const e = randomUUID();
sql(`insert into menu_events (venue_id, visit, kind, at, src, tbl, lang, detail) values ('${venue.id}', '${e}', 'open', (date_trunc('day', now() at time zone 'Europe/Istanbul') - interval '3 days' + interval '21 hours 30 minutes') at time zone 'Europe/Istanbul', 'qr', '3', 'tr', 'menu')`);
// and one from 40 days ago: outside 30 days, inside the previous period of 30
sql(`insert into menu_events (venue_id, visit, kind, at, lang, detail) values ('${venue.id}', '${randomUUID()}', 'open', now() - interval '40 days', 'tr', 'menu')`);
const { data: s, error: se } = await owner.rpc('venue_stats', { p_venue: venue.id, p_days: 30 });
ok(!se && s.days === 30, 'the owner reads the last 30 days');
ok(s.visits === 4 && s.qr === 2, `visits and QR visits (${s.visits}, ${s.qr})`);
ok(s.views === 4 && s.viewers === 2, `drinks opened, and by how many visits (${s.views}, ${s.viewers})`);
ok(s.prev.visits === 1, 'the period before, for comparison');
ok(s.items[0].item === kalecik.id && s.items[0].views === 3 && s.items[0].zero === 1 && s.items[0].visits === 2, 'the most opened drink first, with its alcohol-free views');
ok(!s.items.some((i) => i.item === items[2].id), 'a drink nobody opened is not in the list (the panel shows it as unseen)');
ok(JSON.stringify(s.tables) === JSON.stringify([{ table: '3', visits: 1 }, { table: '7', visits: 1 }]), `visits by table (${JSON.stringify(s.tables)})`);
ok(s.langs.find((l) => l.lang === 'tr').visits === 2 && s.langs.find((l) => l.lang === 'en').visits === 1, 'languages');
ok(s.prefs.length === 2 && s.moods[0].mood === 'refreshing' && s.atelier.visits === 1 && s.atelier.shown === 1, 'preferences, moods and the Atelier');
ok(s.heat.some((h) => h.hour === 21 && h.visits === 1), 'the hours are Istanbul time');
ok(s.daily.reduce((n, x) => n + x.visits, 0) >= 4, 'visits by day');
const week = await owner.rpc('venue_stats', { p_venue: venue.id, p_days: 1 });
ok(week.data.visits === 3, 'a shorter period counts only its own days');

// ── who reads them
const manager = await user('manager');
const staff = await user('staff');
sql(`insert into venue_members (venue_id, user_id, role) values ('${venue.id}', '${uid('manager')}', 'manager'), ('${venue.id}', '${uid('staff')}', 'staff')`);
ok(!(await manager.rpc('venue_stats', { p_venue: venue.id })).error, 'a manager reads them');
ok(Boolean((await staff.rpc('venue_stats', { p_venue: venue.id })).error), 'staff do not');
ok(Boolean((await other.rpc('venue_stats', { p_venue: venue.id })).error), 'another bar does not');
ok(Boolean((await guest.rpc('venue_stats', { p_venue: venue.id })).error), 'a guest does not');

// ── a deleted drink keeps its visits; a deleted bar takes everything with it
await owner.from('menu_items').delete().eq('id', narince.id);
ok(Number(sql(`select count(*) from menu_events where venue_id = '${venue.id}' and kind = 'view' and item_id is null`)) === 1, 'a deleted drink leaves its views behind, without the drink');
sql(`delete from venues where id = '${venue.id}'`);
ok(count() === 0, 'deleting the bar deletes its events');
sql(`delete from venues where id = '${otherVenue.id}'`);

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
