-- Garnish Venue · the bar's team: invitations and roles
-- An owner invites someone by email as a manager or staff member. The panel
-- shows a private link (/panel/davet/<token>) the owner sends by WhatsApp or
-- email; the invitee signs in with that address and accepts. Links last 14 days.
--   venue_invites    pending and used invitations (owners read and revoke them)
--   invite_member    creates or renews an invitation, returns its token
--   invite_info      what an invitation link opens (anyone holding the token)
--   accept_invite    joins the venue with the invited role
--   venue_team       the team with email addresses (members only)
-- Also: a member may leave a venue, and a venue always keeps at least one owner.
-- Safe to run more than once.

-- ───────────────────────────────────────────── invitations
create table if not exists public.venue_invites (
  id          uuid primary key default gen_random_uuid(),
  venue_id    uuid not null references public.venues on delete cascade,
  email       text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role        public.venue_role not null default 'staff' check (role in ('manager', 'staff')),
  -- 64 hex characters from two random UUIDs: unguessable, no extension needed
  token       text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  invited_by  uuid default auth.uid() references auth.users on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  accepted_by uuid references auth.users on delete set null
);
create index if not exists venue_invites_venue on public.venue_invites (venue_id, created_at desc);
-- one open invitation per address and venue (renewing replaces it)
create unique index if not exists venue_invites_open on public.venue_invites (venue_id, lower(email)) where accepted_at is null;

alter table public.venue_invites enable row level security;

drop policy if exists invites_read on public.venue_invites;
create policy invites_read on public.venue_invites for select
  using (public.is_member(venue_id, '{owner}'));
drop policy if exists invites_revoke on public.venue_invites;
create policy invites_revoke on public.venue_invites for delete
  using (public.is_member(venue_id, '{owner}') and accepted_at is null);
-- created only through invite_member, accepted only through accept_invite
revoke insert, update on public.venue_invites from anon, authenticated;

create or replace function public.invite_member(p_venue uuid, p_email text, p_role public.venue_role default 'staff')
returns text
language plpgsql security definer set search_path = public as $$
declare
  addr text := lower(trim(p_email));
  t text;
begin
  if not public.is_member(p_venue, '{owner}') then raise exception 'not allowed'; end if;
  if p_role not in ('manager', 'staff') then raise exception 'bad role'; end if;
  if addr !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'bad email'; end if;
  if exists (
    select 1 from public.venue_members m join auth.users u on u.id = m.user_id
    where m.venue_id = p_venue and lower(u.email) = addr
  ) then raise exception 'already a member'; end if;
  delete from public.venue_invites where venue_id = p_venue and lower(email) = addr and accepted_at is null;
  insert into public.venue_invites (venue_id, email, role) values (p_venue, addr, p_role) returning token into t;
  return t;
end $$;
revoke execute on function public.invite_member(uuid, text, public.venue_role) from public, anon;
grant execute on function public.invite_member(uuid, text, public.venue_role) to authenticated;

-- What the link opens, before signing in: the bar, its world, the role, the address it is for.
create or replace function public.invite_info(p_token text)
returns table (venue_id uuid, venue_name text, world text, role public.venue_role, email text, status text)
language sql stable security definer set search_path = public as $$
  select v.id, v.name, v.world, i.role, i.email,
         case when i.accepted_at is not null then 'used'
              when i.expires_at < now() then 'expired'
              else 'open' end
  from public.venue_invites i join public.venues v on v.id = i.venue_id
  where i.token = p_token;
$$;
grant execute on function public.invite_info(text) to anon, authenticated;

create or replace function public.accept_invite(p_token text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  inv public.venue_invites;
  me text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into inv from public.venue_invites where token = p_token for update;
  if not found then raise exception 'invite not found'; end if;
  if inv.accepted_at is not null then
    -- the same person opening the link again simply arrives at the bar
    if inv.accepted_by = auth.uid() then return inv.venue_id; end if;
    raise exception 'invite used';
  end if;
  if inv.expires_at < now() then raise exception 'invite expired'; end if;
  if me <> lower(inv.email) then raise exception 'wrong email'; end if;
  -- someone already on the team keeps their role
  insert into public.venue_members (venue_id, user_id, role) values (inv.venue_id, auth.uid(), inv.role)
    on conflict (venue_id, user_id) do nothing;
  update public.venue_invites set accepted_at = now(), accepted_by = auth.uid() where id = inv.id;
  return inv.venue_id;
end $$;
revoke execute on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;

-- ───────────────────────────────────────────── the team, with addresses
create or replace function public.venue_team(p_venue uuid)
returns table (user_id uuid, email text, role public.venue_role, joined_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_member(p_venue) then raise exception 'not allowed'; end if;
  return query
    select m.user_id, u.email::text, m.role, m.created_at
    from public.venue_members m join auth.users u on u.id = m.user_id
    where m.venue_id = p_venue
    order by array_position(array['owner', 'manager', 'staff']::public.venue_role[], m.role), m.created_at;
end $$;
revoke execute on function public.venue_team(uuid) from public, anon;
grant execute on function public.venue_team(uuid) to authenticated;

-- ───────────────────────────────────────────── leaving, and the last owner
-- anyone may leave a venue they belong to (owners manage everyone else, policy members_manage)
drop policy if exists members_leave on public.venue_members;
create policy members_leave on public.venue_members for delete
  using (user_id = auth.uid());

-- a venue never loses its last owner (deleting the venue, or the owner's account, still goes through)
create or replace function public.keep_an_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.venues where id = old.venue_id)
     and exists (select 1 from auth.users where id = old.user_id)
     and not exists (select 1 from public.venue_members
                     where venue_id = old.venue_id and role = 'owner' and user_id <> old.user_id)
  then raise exception 'last owner'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists venue_members_keep_owner on public.venue_members;
create trigger venue_members_keep_owner before update or delete on public.venue_members
  for each row execute function public.keep_an_owner();
