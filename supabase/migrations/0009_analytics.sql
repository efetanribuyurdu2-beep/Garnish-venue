-- Garnish Venue · menu analytics
-- What guests do on a bar's menu, counted anonymously so the panel can show the bar how its
-- menu is used: visits, QR scans by table, the drinks guests open (and the ones nobody opens),
-- the hours the menu is read, languages, alcohol-free and allergen preferences, "suggest a
-- drink" moods and the Atelier.
-- No personal data: no IP address, no cookie, no account. A visit is a random id the guest's
-- browser keeps for one tab (sessionStorage), so the same guest tomorrow is a new visit.
--   menu_events   one row per thing that happened; written only by log_events(), read only
--                 through venue_stats() (owners and managers)
-- Safe to run more than once.

create table if not exists public.menu_events (
  id       bigint generated always as identity primary key,
  venue_id uuid not null references public.venues on delete cascade,
  at       timestamptz not null default now(),
  visit    uuid not null,
  -- open: a guest page was opened (detail = menu | item | atelier)
  -- view: a drink was opened (item; detail = zero for its alcohol-free version)
  -- prefs: a preference was switched on (detail = zero | allergen id | large)
  -- suggest: "suggest a drink" with a mood (detail = the mood)
  -- atelier: the guest showed their own cocktail to the bartender (detail = the frame)
  kind     text not null check (kind in ('open', 'view', 'prefs', 'suggest', 'atelier')),
  item_id  uuid references public.menu_items on delete set null,
  tbl      text check (tbl ~ '^[A-Za-z0-9_-]{1,8}$'),
  lang     text check (lang in ('tr', 'en')),
  src      text check (src in ('qr', 'link')),
  detail   text check (detail ~ '^[a-z0-9:_-]{1,40}$')
);
create index if not exists menu_events_venue_at on public.menu_events (venue_id, at);
create index if not exists menu_events_visit on public.menu_events (visit, at);

alter table public.menu_events enable row level security;
-- no policies and no grants: only the functions below touch it
revoke all on public.menu_events from anon, authenticated;

-- A guest page sends what happened, in small batches. Only published bars count (the demo bars
-- and draft previews never call it); bad rows are dropped, not refused, so a guest never sees an
-- error. At most 30 events a call and 400 a visit a day, so a script cannot flood a bar's numbers.
create or replace function public.log_events(p_slug text, p_visit uuid, p_events jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare
  v uuid;
  room int;
  n int;
begin
  if p_visit is null or jsonb_typeof(p_events) is distinct from 'array' then return 0; end if;
  select id into v from venues where slug = p_slug and published;
  if v is null then return 0; end if;
  select 400 - count(*) into room from menu_events where visit = p_visit and at > now() - interval '1 day';
  if room <= 0 then return 0; end if;
  insert into menu_events (venue_id, visit, kind, item_id, tbl, lang, src, detail)
  select v, p_visit, e->>'k',
         (select i.id from menu_items i where i.venue_id = v and i.id::text = e->>'item'),
         case when e->>'t' ~ '^[A-Za-z0-9_-]{1,8}$' then e->>'t' end,
         case when e->>'l' in ('tr', 'en') then e->>'l' end,
         case when e->>'s' in ('qr', 'link') then e->>'s' end,
         case when e->>'d' ~ '^[a-z0-9:_-]{1,40}$' then e->>'d' end
  from (select e from jsonb_array_elements(p_events) e limit least(30, room)) x
  where jsonb_typeof(e) = 'object' and e->>'k' in ('open', 'view', 'prefs', 'suggest', 'atelier')
    -- a drink view must name one of this bar's drinks
    and (e->>'k' <> 'view' or exists (select 1 from menu_items i where i.venue_id = v and i.id::text = e->>'item'));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.log_events(text, uuid, jsonb) from public;
grant execute on function public.log_events(text, uuid, jsonb) to anon, authenticated;

-- The panel's numbers for the last p_days days (Istanbul time), for owners and managers.
create or replace function public.venue_stats(p_venue uuid, p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  d int := greatest(1, least(coalesce(p_days, 30), 365));
  since timestamptz := now() - make_interval(days => d);
  before timestamptz := now() - make_interval(days => 2 * d);
  tz text := 'Europe/Istanbul';
  r jsonb;
begin
  if not public.is_member(p_venue, '{owner,manager}') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  with ev as (select * from menu_events where venue_id = p_venue and at >= since),
  prev as (select * from menu_events where venue_id = p_venue and at >= before and at < since)
  select jsonb_build_object(
    'days', d,
    'since', since,
    'first', (select min(at) from menu_events where venue_id = p_venue),
    'visits', (select count(distinct visit) from ev),
    'qr', (select count(distinct visit) from ev where src = 'qr'),
    'views', (select count(*) from ev where kind = 'view'),
    'viewers', (select count(distinct visit) from ev where kind = 'view'),
    'prev', jsonb_build_object(
      'visits', (select count(distinct visit) from prev),
      'views', (select count(*) from prev where kind = 'view')),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'visits', visits, 'views', views) order by day)
       from (select (at at time zone tz)::date as day, count(distinct visit) as visits, count(*) filter (where kind = 'view') as views
             from ev group by 1) x), '[]'),
    'heat', coalesce((select jsonb_agg(jsonb_build_object('dow', dow, 'hour', hour, 'visits', visits))
       from (select extract(isodow from at at time zone tz)::int as dow, extract(hour from at at time zone tz)::int as hour,
                    count(distinct visit) as visits
             from ev group by 1, 2) x), '[]'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('item', item_id, 'views', views, 'zero', zero, 'visits', visits) order by views desc)
       from (select item_id, count(*) as views, count(*) filter (where detail = 'zero') as zero, count(distinct visit) as visits
             from ev where kind = 'view' and item_id is not null group by 1) x), '[]'),
    'tables', coalesce((select jsonb_agg(jsonb_build_object('table', tbl, 'visits', visits) order by visits desc, tbl)
       from (select tbl, count(distinct visit) as visits from ev where tbl is not null group by 1) x), '[]'),
    'langs', coalesce((select jsonb_agg(jsonb_build_object('lang', lang, 'visits', visits) order by visits desc)
       from (select lang, count(distinct visit) as visits from ev where kind = 'open' and lang is not null group by 1) x), '[]'),
    'prefs', coalesce((select jsonb_agg(jsonb_build_object('pref', detail, 'visits', visits) order by visits desc)
       from (select detail, count(distinct visit) as visits from ev where kind = 'prefs' and detail is not null group by 1) x), '[]'),
    'moods', coalesce((select jsonb_agg(jsonb_build_object('mood', detail, 'n', n) order by n desc)
       from (select detail, count(*) as n from ev where kind = 'suggest' and detail is not null group by 1) x), '[]'),
    'atelier', jsonb_build_object(
      'visits', (select count(distinct visit) from ev where kind = 'open' and detail = 'atelier'),
      'shown', (select count(*) from ev where kind = 'atelier'))
  ) into r;
  return r;
end $$;
revoke all on function public.venue_stats(uuid, int) from public;
grant execute on function public.venue_stats(uuid, int) to authenticated;
