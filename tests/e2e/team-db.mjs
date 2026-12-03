// The bar's team in the database: invitations, accepting, roles, leaving, the last owner.
// Runs against a local Supabase (see CLAUDE.md, "Local Supabase for development") with every migration applied,
// signing up real users through Auth and calling the same functions the panel calls. Each run uses fresh addresses.
// Run: SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=… DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres node tests/e2e/team-db.mjs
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

const owner = await user('owner');
const { data: venue, error: ve } = await owner.rpc('create_venue', { p_slug: `team-${run}`, p_name: 'Ekip Barı', p_city: 'İstanbul', p_world: 'jazz' });
if (ve) throw ve;

// ── inviting
const inv = await owner.rpc('invite_member', { p_venue: venue.id, p_email: ` ${mail('staff').toUpperCase()} `, p_role: 'staff' });
ok(!inv.error && /^[0-9a-f]{64}$/.test(inv.data), 'the owner invites a staff member and gets a 64-character token');
const token = inv.data;

const anon = client();
const info = await anon.rpc('invite_info', { p_token: token });
const row = info.data?.[0];
ok(row && row.venue_name === 'Ekip Barı' && row.world === 'jazz' && row.role === 'staff' && row.status === 'open', 'anyone holding the link sees the bar, its world, the role and that it is open');
ok(row?.email === mail('staff'), 'the invited address is stored trimmed and in lower case');
ok((await anon.rpc('invite_info', { p_token: 'x'.repeat(64) })).data?.length === 0, 'a made-up token opens nothing');
ok(errOf(await anon.rpc('accept_invite', { p_token: token })) !== '', 'accepting needs a signed-in user');

const stranger = await user('stranger');
ok(errOf(await stranger.rpc('accept_invite', { p_token: token })).includes('wrong email'), 'someone signed in with another address cannot accept');

const staff = await user('staff');
const acc = await staff.rpc('accept_invite', { p_token: token });
ok(acc.data === venue.id, 'the invited person accepts and gets the venue back');
ok(sql(`select role from venue_members where venue_id = '${venue.id}' and user_id = (select id from auth.users where email = '${mail('staff')}')`) === 'staff', 'they join with the invited role');
ok((await staff.rpc('accept_invite', { p_token: token })).data === venue.id, 'opening the used link again simply returns to the bar');
ok(errOf(await stranger.rpc('accept_invite', { p_token: token })).includes('invite used'), 'a used link does not work for anyone else');
ok((await anon.rpc('invite_info', { p_token: token })).data?.[0]?.status === 'used', 'the link now reads as used');

// ── the team
const team = await staff.rpc('venue_team', { p_venue: venue.id });
ok(team.data?.length === 2 && team.data[0].role === 'owner' && team.data[0].email === mail('owner') && team.data[1].email === mail('staff'), 'members see the team with addresses, owners first');
ok(errOf(await stranger.rpc('venue_team', { p_venue: venue.id })).includes('not allowed'), 'outsiders cannot list the team');
ok(errOf(await staff.rpc('invite_member', { p_venue: venue.id, p_email: mail('x'), p_role: 'staff' })).includes('not allowed'), 'staff cannot invite');
ok(errOf(await owner.rpc('invite_member', { p_venue: venue.id, p_email: mail('staff'), p_role: 'manager' })).includes('already a member'), 'inviting someone already on the team says so');
ok(errOf(await owner.rpc('invite_member', { p_venue: venue.id, p_email: mail('y'), p_role: 'owner' })).includes('bad role'), 'an invitation cannot make an owner');
ok(errOf(await owner.rpc('invite_member', { p_venue: venue.id, p_email: 'not-an-address', p_role: 'staff' })).includes('bad email'), 'a malformed address is refused');

// ── renewing and revoking
const t1 = (await owner.rpc('invite_member', { p_venue: venue.id, p_email: mail('manager'), p_role: 'manager' })).data;
const t2 = (await owner.rpc('invite_member', { p_venue: venue.id, p_email: mail('manager'), p_role: 'manager' })).data;
ok(t1 && t2 && t1 !== t2, 'inviting the same address again makes a new link');
ok((await anon.rpc('invite_info', { p_token: t1 })).data?.length === 0, 'and the old link stops working');
const open = await owner.from('venue_invites').select('email, role').eq('venue_id', venue.id).is('accepted_at', null);
ok(open.data?.length === 1 && open.data[0].role === 'manager', 'the owner sees one open invitation');
ok((await staff.from('venue_invites').select('id').eq('venue_id', venue.id)).data?.length === 0, 'staff do not see invitations or their links');
const forged = await owner.from('venue_invites').insert({ venue_id: venue.id, email: mail('forged'), role: 'manager' });
ok(forged.error !== null, 'invitations cannot be written to the table directly');
const revoke = await owner.from('venue_invites').delete().eq('token', t2).select('id');
ok(revoke.data?.length === 1, 'the owner revokes an open invitation');
ok((await anon.rpc('invite_info', { p_token: t2 })).data?.length === 0, 'a revoked link opens nothing');

// ── expiry
const t3 = (await owner.rpc('invite_member', { p_venue: venue.id, p_email: mail('late'), p_role: 'staff' })).data;
sql(`update venue_invites set expires_at = now() - interval '1 minute' where token = '${t3}'`);
const late = await user('late');
ok(errOf(await late.rpc('accept_invite', { p_token: t3 })).includes('invite expired'), 'an expired link cannot be accepted');
ok((await anon.rpc('invite_info', { p_token: t3 })).data?.[0]?.status === 'expired', 'and reads as expired');

// ── roles
const staffId = sql(`select id from auth.users where email = '${mail('staff')}'`);
const ownerId = sql(`select id from auth.users where email = '${mail('owner')}'`);
const up = await owner.from('venue_members').update({ role: 'manager' }).eq('venue_id', venue.id).eq('user_id', staffId).select('role');
ok(up.data?.[0]?.role === 'manager', 'the owner makes the staff member a manager');
const self = await staff.from('venue_members').update({ role: 'owner' }).eq('venue_id', venue.id).eq('user_id', staffId).select('role');
ok(!self.data?.length, 'a manager cannot make themselves owner');
ok(errOf(await staff.rpc('invite_member', { p_venue: venue.id, p_email: mail('z'), p_role: 'staff' })).includes('not allowed'), 'managers cannot invite either');

// ── the last owner, and leaving
ok(errOf(await owner.from('venue_members').delete().eq('venue_id', venue.id).eq('user_id', ownerId)).includes('last owner'), 'the last owner cannot leave');
ok(errOf(await owner.from('venue_members').update({ role: 'manager' }).eq('venue_id', venue.id).eq('user_id', ownerId)).includes('last owner'), 'nor step down');
const two = await owner.from('venue_members').update({ role: 'owner' }).eq('venue_id', venue.id).eq('user_id', staffId).select('role');
ok(two.data?.[0]?.role === 'owner', 'an owner can make a partner owner too');
const stepDown = await owner.from('venue_members').update({ role: 'manager' }).eq('venue_id', venue.id).eq('user_id', ownerId).select('role');
ok(!stepDown.error && stepDown.data?.[0]?.role === 'manager', 'with another owner, an owner can step down');
const back = await staff.from('venue_members').update({ role: 'owner' }).eq('venue_id', venue.id).eq('user_id', ownerId).select('role');
ok(back.data?.[0]?.role === 'owner', 'and be made owner again');
const leave = await staff.from('venue_members').delete().eq('venue_id', venue.id).eq('user_id', staffId).select('user_id');
ok(leave.data?.length === 1, 'a member leaves the bar');
ok((await owner.rpc('venue_team', { p_venue: venue.id })).data?.length === 1, 'and is gone from the team');

// ── deleting the venue still works
const del = await owner.from('venues').delete().eq('id', venue.id).select('id');
ok(!del.error && del.data?.length === 1, 'the owner can still delete the venue (the last-owner rule steps aside)');
ok(sql(`select count(*) from venue_invites where venue_id = '${venue.id}'`) === '0', 'its invitations go with it');

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
