// Draft preview links in the database: who can make one, what a link opens, renewing, expiry, and that
// nothing else leaks. Runs against a local Supabase with every migration applied (see CLAUDE.md), with real
// users signed up through Auth calling the same functions as the panel and the guest pages. Fresh names each run.
// Run: SUPABASE_ANON_KEY=… DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres node tests/e2e/preview-db.mjs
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
const errOf = (r) => r.error?.message ?? '';
const HEX = /^[0-9a-f]{64}$/;

// a bar with one section, two drinks on the menu and one sold out
const owner = await user('owner');
const { data: venue, error: ve } = await owner.rpc('create_venue', { p_slug: `taslak-${run}`, p_name: 'Taslak Bar', p_city: 'İstanbul', p_world: 'riviera' });
if (ve) throw ve;
const { data: section } = await owner.from('menu_sections').insert({ venue_id: venue.id, title: { tr: 'İmzalar', en: 'Signatures' }, position: 0 }).select().single();
const recipe = { parts: [{ id: 'gin', ml: 30 }, { id: 'campari', ml: 30 }, { id: 'sweet-vermouth', ml: 30 }], method: 'stir', glass: 'rocks', ice: 'big', garnish: 'orange-peel' };
const add = (slug, available, position) =>
  owner.from('menu_items').insert({ venue_id: venue.id, section_id: section.id, slug, name: { tr: slug, en: slug }, price: 76000, recipe, available, position });
for (const r of [await add('negroni', true, 0), await add('boulevardier', true, 1), await add('bitti', false, 2)]) if (r.error) throw r.error;

const anon = client();
ok((await anon.from('venues').select('id').eq('id', venue.id)).data?.length === 0, 'an unpublished bar is hidden from guests');

// ── making the link
const first = await owner.rpc('preview_link', { p_venue: venue.id });
const link = first.data?.[0];
ok(!first.error && HEX.test(link?.token ?? ''), 'the owner gets a 64-character preview link');
const days = (new Date(link.expires_at) - Date.now()) / 86_400_000;
ok(days > 6.9 && days <= 7, 'it lasts seven days');
ok((await owner.rpc('preview_link', { p_venue: venue.id })).data?.[0]?.token === link.token, 'asking again gives the same link, so a shared one keeps working');

const manager = await user('manager');
const staff = await user('staff');
sql(`insert into venue_members (venue_id, user_id, role) select '${venue.id}', id, 'manager' from auth.users where email = '${mail('manager')}'`);
sql(`insert into venue_members (venue_id, user_id, role) select '${venue.id}', id, 'staff' from auth.users where email = '${mail('staff')}'`);
ok((await manager.rpc('preview_link', { p_venue: venue.id })).data?.[0]?.token === link.token, 'a manager gets the same link');
ok(errOf(await staff.rpc('preview_link', { p_venue: venue.id })).includes('not allowed'), 'staff cannot make one');
const stranger = await user('stranger');
ok(errOf(await stranger.rpc('preview_link', { p_venue: venue.id })).includes('not allowed'), 'nor can someone from another bar');
ok(errOf(await anon.rpc('preview_link', { p_venue: venue.id })) !== '', 'nor a guest');

// ── what a link opens
const opened = (await anon.rpc('preview_menu', { p_token: link.token })).data;
ok(opened?.venue?.slug === `taslak-${run}` && opened.venue.published === false, 'a guest holding the link opens the unpublished bar');
ok(opened?.sections?.length === 1 && opened.sections[0].title.tr === 'İmzalar', 'with its sections');
ok(opened?.items?.map((i) => i.slug).join(',') === 'negroni,boulevardier', 'and the drinks guests would see, in order, without the sold-out one');
ok(opened?.items?.[0]?.recipe?.parts?.length === 3 && opened.items[0].price === 76000, 'each drink as the guest menu reads it (recipe, price)');
ok(new Date(opened?.expires_at).getTime() === new Date(link.expires_at).getTime(), 'the page learns until when the link works');
ok((await anon.rpc('preview_menu', { p_token: 'f'.repeat(64) })).data === null, 'a made-up token opens nothing');
const peek = await anon.from('venue_previews').select('*');
ok(peek.error || peek.data?.length === 0, 'guests cannot list preview links');
const direct = await owner.from('venue_previews').select('*');
ok(direct.error || direct.data?.length === 0, 'nor can the owner read the table directly (only through the functions)');
ok((await owner.from('venue_previews').insert({ venue_id: venue.id })).error, 'nobody writes the table directly');

// ── renewing, expiry
const renewed = (await owner.rpc('preview_link', { p_venue: venue.id, p_renew: true })).data?.[0];
ok(HEX.test(renewed?.token ?? '') && renewed.token !== link.token, 'renewing makes a new link');
ok((await anon.rpc('preview_menu', { p_token: link.token })).data === null, 'and the old one stops working');
ok((await anon.rpc('preview_menu', { p_token: renewed.token })).data?.venue?.id === venue.id, 'the new one works');

sql(`update venue_previews set expires_at = now() + interval '20 hours' where venue_id = '${venue.id}'`);
const late = (await owner.rpc('preview_link', { p_venue: venue.id })).data?.[0];
ok(late?.token !== renewed.token && (new Date(late.expires_at) - Date.now()) / 86_400_000 > 6.9, 'a link with less than a day left is replaced by a fresh week');

sql(`update venue_previews set expires_at = now() - interval '1 minute' where venue_id = '${venue.id}'`);
ok((await anon.rpc('preview_menu', { p_token: late.token })).data === null, 'an expired link opens nothing');

// ── after publishing, deleting
const live = (await owner.rpc('preview_link', { p_venue: venue.id })).data?.[0];
await owner.from('venues').update({ published: true }).eq('id', venue.id);
ok((await anon.from('venues').select('id').eq('id', venue.id)).data?.length === 1, 'once published, guests read the bar as usual');
ok((await anon.rpc('preview_menu', { p_token: live.token })).data?.venue?.published === true, 'and a link shared before still opens it');
await owner.from('venues').delete().eq('id', venue.id);
ok(sql(`select count(*) from venue_previews where venue_id = '${venue.id}'`) === '0', 'deleting the bar deletes its link');

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
