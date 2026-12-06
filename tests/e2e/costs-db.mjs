// Cost and margin in the database (0008): owners and managers keep the bar's bottle prices, line costs and VAT
// settings; staff, other bars and guests never read or write them; a line's cost stays with its own bar.
// Runs against a local Supabase with every migration applied (see CLAUDE.md), with real users signed up through Auth.
// Run: SUPABASE_ANON_KEY=… node tests/e2e/costs-db.mjs
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';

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
const rowsOf = async (q) => (await q).data ?? [];

const owner = await user('owner');
const { data: venue, error: ve } = await owner.rpc('create_venue', { p_slug: `maliyet-${run}`, p_name: 'Maliyet Bar', p_city: 'İstanbul', p_world: 'jazz' });
if (ve) throw ve;
await owner.from('venues').update({ published: true }).eq('id', venue.id);
const { data: section } = await owner.from('menu_sections').insert({ venue_id: venue.id, title: { tr: 'Menü', en: 'Menu' }, position: 0 }).select().single();
const { data: wine } = await owner.from('menu_items').insert({ venue_id: venue.id, section_id: section.id, slug: 'kalecik', name: { tr: 'Kalecik', en: 'Kalecik' }, kind: 'wine', recipe: null, price: 52000, position: 0 }).select().single();
const ownerId = sql(`select id from auth.users where email = '${mail('owner')}'`);

// ── the owner keeps them
const f = await owner.from('venue_finance').upsert({ venue_id: venue.id, vat_alcohol: 20, vat_other: 10, target: 24, extra: 1500 }).select().single();
ok(!f.error && f.data.target === 24 && f.data.updated_by === ownerId, 'the owner sets VAT, target and the extra per cocktail; the row says who');
const g = await owner.from('ingredient_costs').upsert([{ venue_id: venue.id, ingredient_id: 'gin', unit_ml: 700, unit_price: 140000 }, { venue_id: venue.id, ingredient_id: 'mint', use_price: 1500 }]).select();
ok(!g.error && g.data.length === 2, 'and bottle prices (by the bottle, or by the handful)');
const up = await owner.from('ingredient_costs').upsert({ venue_id: venue.id, ingredient_id: 'gin', unit_ml: 700, unit_price: 155000 }).select().single();
ok(up.data?.unit_price === 155000 && up.data.updated_at >= g.data[0].updated_at, 'a new price replaces the old one and is dated');
const c = await owner.from('item_costs').upsert({ item_id: wine.id, venue_id: venue.id, cost: 9000, alt_cost: 42000 }).select().single();
ok(!c.error && c.data.cost === 9000, 'and what a glass of wine costs, with its bottle');
ok((await owner.from('ingredient_costs').insert({ venue_id: venue.id, ingredient_id: 'Bad Id!', unit_price: 1 })).error, 'ingredient ids are checked');
ok((await owner.from('ingredient_costs').insert({ venue_id: venue.id, ingredient_id: 'rum', unit_ml: 0, unit_price: 1 })).error, 'a bottle has a size');
ok((await owner.from('venue_finance').update({ target: 2 }).eq('venue_id', venue.id)).error, 'and the target is sensible');

// ── a manager too; staff, strangers and guests not
const manager = await user('manager');
const staff = await user('staff');
const stranger = await user('stranger');
sql(`insert into venue_members (venue_id, user_id, role) select '${venue.id}', id, 'manager' from auth.users where email = '${mail('manager')}'`);
sql(`insert into venue_members (venue_id, user_id, role) select '${venue.id}', id, 'staff' from auth.users where email = '${mail('staff')}'`);
ok((await rowsOf(manager.from('ingredient_costs').select('*').eq('venue_id', venue.id))).length === 2, 'a manager reads the bottle prices');
ok(!(await manager.from('ingredient_costs').upsert({ venue_id: venue.id, ingredient_id: 'campari', unit_ml: 700, unit_price: 105000 })).error, 'and writes them');
for (const [who, c2] of [['staff', staff], ['someone from another bar', stranger], ['a guest', client()]]) {
  const seen = [
    ...(await rowsOf(c2.from('venue_finance').select('*').eq('venue_id', venue.id))),
    ...(await rowsOf(c2.from('ingredient_costs').select('*').eq('venue_id', venue.id))),
    ...(await rowsOf(c2.from('item_costs').select('*').eq('venue_id', venue.id))),
  ];
  ok(seen.length === 0, `${who} reads no cost at all`);
  const w = await c2.from('ingredient_costs').upsert({ venue_id: venue.id, ingredient_id: 'vodka', unit_ml: 700, unit_price: 1 });
  ok(Boolean(w.error), `nor writes one`);
}
ok(sql(`select count(*) from ingredient_costs where venue_id = '${venue.id}' and ingredient_id = 'vodka'`) === '0', 'nothing was written by them');
const guestItem = (await rowsOf(client().from('menu_items').select('*').eq('venue_id', venue.id)))[0];
ok(guestItem && !('cost' in guestItem), 'the guest menu’s rows carry no cost');

// ── a line's cost stays with its bar
const other = await stranger.rpc('create_venue', { p_slug: `baska-${run}`, p_name: 'Başka', p_city: 'İzmir', p_world: 'tiki' });
const sneak = await stranger.from('item_costs').upsert({ item_id: wine.id, venue_id: other.data.id, cost: 1 });
ok(Boolean(sneak.error), 'another bar cannot attach a cost to this bar’s line');
const { data: otherSection } = await stranger.from('menu_sections').insert({ venue_id: other.data.id, title: { tr: 'M', en: 'M' }, position: 0 }).select().single();
const { data: theirs } = await stranger.from('menu_items').insert({ venue_id: other.data.id, section_id: otherSection.id, slug: 'bira', name: { tr: 'Bira', en: 'Beer' }, kind: 'beer', recipe: null, price: 30000, position: 0 }).select().single();
ok(Boolean((await owner.from('item_costs').upsert({ item_id: theirs.id, venue_id: venue.id, cost: 1 })).error), 'nor can this bar cost another bar’s line');

// ── deleting
await owner.from('menu_items').delete().eq('id', wine.id);
ok(sql(`select count(*) from item_costs where item_id = '${wine.id}'`) === '0', 'deleting a line deletes its cost');
await owner.from('venues').delete().eq('id', venue.id);
ok(sql(`select (select count(*) from venue_finance where venue_id = '${venue.id}') + (select count(*) from ingredient_costs where venue_id = '${venue.id}')`) === '0', 'deleting the bar deletes its costs');

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
