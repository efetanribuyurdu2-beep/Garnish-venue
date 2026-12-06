-- Garnish Venue · draft preview links
-- Before a bar publishes, it sees its menu as guests will: the panel asks for a
-- private link (/v/<slug>?taslak=<token>, 7 days) that opens the guest menu, the
-- drink pages, the Atelier and the printed list of the unpublished venue for
-- anyone holding it (a partner without an account, say). Renewing ends the old link.
--   venue_previews   one link per venue (no direct access: only the functions below)
--   preview_link     the venue's link, made or renewed (owners and managers)
--   preview_menu     what a link opens: the venue, its sections, its available items
-- Safe to run more than once.

create table if not exists public.venue_previews (
  venue_id   uuid primary key references public.venues on delete cascade,
  -- 64 hex characters from two random UUIDs, as for invitations
  token      text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
alter table public.venue_previews enable row level security;
revoke all on public.venue_previews from anon, authenticated;

create or replace function public.preview_link(p_venue uuid, p_renew boolean default false)
returns table (token text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_member(p_venue, '{owner,manager}') then raise exception 'not allowed'; end if;
  -- renewing ends the old link; a link with less than a day left is replaced, so a shared one keeps working a while
  delete from public.venue_previews v
   where v.venue_id = p_venue and (p_renew or v.expires_at < now() + interval '1 day');
  insert into public.venue_previews (venue_id) values (p_venue) on conflict (venue_id) do nothing;
  return query select v.token, v.expires_at from public.venue_previews v where v.venue_id = p_venue;
end $$;

create or replace function public.preview_menu(p_token text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'venue', to_jsonb(v),
    'sections', coalesce((select jsonb_agg(to_jsonb(s) order by s.position) from public.menu_sections s where s.venue_id = v.id), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.position) from public.menu_items i where i.venue_id = v.id and i.available), '[]'::jsonb),
    'expires_at', p.expires_at)
  from public.venue_previews p
  join public.venues v on v.id = p.venue_id
  where p.token = p_token and p.expires_at > now()
$$;

revoke execute on function public.preview_link(uuid, boolean) from public, anon;
grant execute on function public.preview_link(uuid, boolean) to authenticated;
grant execute on function public.preview_menu(text) to anon, authenticated;
