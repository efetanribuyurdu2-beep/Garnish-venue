-- Garnish Venue · compliance: who confirmed each line, and is the printed list still right?
-- Allergens and ingredients come from the recipe; the bar has the last word. An owner or a
-- manager confirms a line ("içindekileri ve alerjenleri kontrol ettim"): the line keeps the date,
-- and the record of who confirmed what stays, append-only, like the price history. When what
-- the confirmation covers changes (the recipe's bottles, the garnish, a 0% version, declared
-- allergens; for wine, beer, food: the description and origin), the database drops it.
-- Every printed price list is recorded with what it said, so the panel can tell when the list
-- at the door no longer matches the menu (a price changed, a line was added…).
--   item_content(row)    what a confirmation covers, as a fingerprint
--   menu_items.checked_at  set only by verify_items(); cleared when the content changes
--   item_checks          every confirmation (who, when, what the panel showed), append-only
--   print_runs           every printed list (who, when, language, paper, each line's price and content)
--   verify_items         confirm lines (owners and managers)
--   record_print         record a print (any member: staff often print the list)
--   print_status         the last print and what changed since (members)
-- Safe to run more than once.

-- ───────────────────────────────────────────── what a confirmation covers
-- Cocktails: the recipe's bottles (not the measures), the garnish, whether a 0% version is offered.
-- Everything else: the description and origin (they are its ingredients on the menu). All: declared allergens.
-- tests/e2e/compliance-db.mjs checks that src/lib/compliance.ts builds the same text.
create or replace function public.item_content(i public.menu_items) returns text
language sql immutable set search_path = pg_catalog as $$
  select md5(concat_ws('|',
    i.kind,
    case when i.kind = 'cocktail'
      then coalesce((select string_agg(distinct (p->>'id') collate "C", ',' order by (p->>'id') collate "C")
                     from jsonb_array_elements(coalesce(i.recipe->'parts', '[]'::jsonb)) p), '')
      else concat_ws('/', i.description->>'tr', i.description->>'en') end,
    case when i.kind = 'cocktail'
      then coalesce(i.recipe->>'garnish', '')
      else concat_ws('/', i.details->'origin'->>'tr', i.details->'origin'->>'en') end,
    case when i.kind = 'cocktail' and i.zero_price is not null then '0%' else '' end,
    coalesce((select string_agg(distinct a collate "C", ',' order by a collate "C") from unnest(i.extra_allergens) a), '')))
$$;

-- ───────────────────────────────────────────── a line's confirmation
alter table public.menu_items add column if not exists checked_at timestamptz;

create or replace function public.menu_items_check_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  -- only verify_items() sets it
  if coalesce(current_setting('garnish.verifying', true), '') <> 'on' then
    new.checked_at := case when tg_op = 'UPDATE' then old.checked_at end;
  end if;
  -- what it covered changed: it no longer holds
  if tg_op = 'UPDATE' and new.checked_at is not null and public.item_content(new) is distinct from public.item_content(old) then
    new.checked_at := null;
  end if;
  return new;
end $$;
drop trigger if exists menu_items_check on public.menu_items;
create trigger menu_items_check before insert or update on public.menu_items
  for each row execute function public.menu_items_check_guard();

create table if not exists public.item_checks (
  id         bigint generated always as identity primary key,
  item_id    uuid not null references public.menu_items on delete cascade,
  venue_id   uuid not null references public.venues on delete cascade,
  content    text not null,
  -- what the panel showed when it was confirmed: name, ingredients, allergens, the 0% version's
  shown      jsonb not null default '{}',
  checked_at timestamptz not null default now(),
  checked_by uuid default auth.uid() references auth.users on delete set null
);
create index if not exists item_checks_venue on public.item_checks (venue_id, checked_at desc);
create index if not exists item_checks_item on public.item_checks (item_id, checked_at desc);
alter table public.item_checks enable row level security;
drop policy if exists checks_read on public.item_checks;
create policy checks_read on public.item_checks for select using (public.is_member(venue_id));
revoke insert, update, delete on public.item_checks from anon, authenticated;

-- p_checks: [{ "item": uuid, "shown": {…} }, …]; lines of another venue are ignored. Returns how many were confirmed.
create or replace function public.verify_items(p_venue uuid, p_checks jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_member(p_venue, '{owner,manager}') then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_checks) is distinct from 'array' or octet_length(p_checks::text) > 500000 then raise exception 'bad checks'; end if;
  perform set_config('garnish.verifying', 'on', true);
  with c as (
    select distinct on (item) item, shown
    from (select (x->>'item')::uuid as item, coalesce(x->'shown', '{}'::jsonb) as shown from jsonb_array_elements(p_checks) x) y
  ), done as (
    update public.menu_items i set checked_at = now()
      from c where i.id = c.item and i.venue_id = p_venue
      returning i.id, public.item_content(i) as content, c.shown
  )
  insert into public.item_checks (item_id, venue_id, content, shown)
    select id, p_venue, content, shown from done;
  get diagnostics n = row_count;
  perform set_config('garnish.verifying', '', true);
  return n;
end $$;

-- ───────────────────────────────────────────── printed lists
create table if not exists public.print_runs (
  id         bigint generated always as identity primary key,
  venue_id   uuid not null references public.venues on delete cascade,
  printed_at timestamptz not null default now(),
  printed_by uuid default auth.uid() references auth.users on delete set null,
  lang       text not null default 'tr' check (lang in ('tr', 'en')),
  -- world: the world's colours · light: ink-saving paper · elsewhere: marked as printed from the panel
  paper      text not null default 'world' check (paper in ('world', 'light', 'elsewhere')),
  -- the lines on the list: { item id: { name, price, zero, content } }
  lines      jsonb not null default '{}'
);
create index if not exists print_runs_venue on public.print_runs (venue_id, printed_at desc);
alter table public.print_runs enable row level security;
drop policy if exists prints_read on public.print_runs;
create policy prints_read on public.print_runs for select using (public.is_member(venue_id));
revoke insert, update, delete on public.print_runs from anon, authenticated;

-- the lines guests see now (the printed list shows the same), as print_runs.lines keeps them
create or replace function public.print_lines(p_venue uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(i.id, jsonb_build_object('name', i.name, 'price', i.price, 'zero', i.zero_price, 'content', public.item_content(i))), '{}'::jsonb)
  from public.menu_items i where i.venue_id = p_venue and i.available
$$;
revoke execute on function public.print_lines(uuid) from public, anon, authenticated;

create or replace function public.record_print(p_venue uuid, p_lang text default 'tr', p_paper text default 'world')
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  now_lines jsonb;
  prev public.print_runs;
  stamp timestamptz;
begin
  if not public.is_member(p_venue) then raise exception 'not allowed'; end if;
  now_lines := public.print_lines(p_venue);
  -- printing the same list again a few minutes later (a second copy, a cancelled dialog) is one print
  select * into prev from public.print_runs r where r.venue_id = p_venue order by r.printed_at desc, r.id desc limit 1;
  if prev.id is not null and prev.lines = now_lines and prev.lang = p_lang and prev.paper = p_paper and prev.printed_at > now() - interval '10 minutes' then
    return prev.printed_at;
  end if;
  insert into public.print_runs (venue_id, lang, paper, lines) values (p_venue, p_lang, p_paper, now_lines)
    returning printed_at into stamp;
  return stamp;
end $$;

-- { last: { at, by, lang, paper } | null, changes: [{ item, name, kind, from, to }] }
-- kind: price · zero (the 0% price) · new (on the menu, not on the list) · content (ingredients or allergens) · name · gone (on the list, no longer on the menu)
create or replace function public.print_status(p_venue uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r public.print_runs;
  now_lines jsonb;
  changes jsonb;
begin
  if not public.is_member(p_venue) then raise exception 'not allowed'; end if;
  select * into r from public.print_runs p where p.venue_id = p_venue order by p.printed_at desc, p.id desc limit 1;
  if r.id is null then return jsonb_build_object('last', null, 'changes', '[]'::jsonb); end if;
  now_lines := public.print_lines(p_venue);
  with n as (select key as id, value as v from jsonb_each(now_lines)),
       w as (select key as id, value as v from jsonb_each(r.lines)),
       ch as (
         select n.id, n.v->'name' as name, 'new' as kind, null::int as was_p, (n.v->>'price')::int as now_p
           from n where not exists (select 1 from w where w.id = n.id)
         union all
         select n.id, n.v->'name', 'price', (w.v->>'price')::int, (n.v->>'price')::int
           from n join w using (id) where (w.v->>'price')::int is distinct from (n.v->>'price')::int
         union all
         select n.id, n.v->'name', 'zero', (w.v->>'zero')::int, (n.v->>'zero')::int
           from n join w using (id) where (w.v->>'zero')::int is distinct from (n.v->>'zero')::int
         union all
         select n.id, n.v->'name', 'content', null, null
           from n join w using (id) where w.v->>'content' is distinct from n.v->>'content'
         union all
         select n.id, n.v->'name', 'name', null, null
           from n join w using (id) where w.v->'name' is distinct from n.v->'name'
         union all
         select w.id, w.v->'name', 'gone', (w.v->>'price')::int, null
           from w where not exists (select 1 from n where n.id = w.id))
  select coalesce(jsonb_agg(jsonb_build_object('item', id, 'name', name, 'kind', kind, 'from', was_p, 'to', now_p)), '[]'::jsonb) into changes from ch;
  return jsonb_build_object(
    'last', jsonb_build_object('at', r.printed_at, 'by', (select u.email from auth.users u where u.id = r.printed_by), 'lang', r.lang, 'paper', r.paper),
    'changes', changes);
end $$;

revoke execute on function public.verify_items(uuid, jsonb) from public, anon;
grant execute on function public.verify_items(uuid, jsonb) to authenticated;
revoke execute on function public.record_print(uuid, text, text) from public, anon;
grant execute on function public.record_print(uuid, text, text) to authenticated;
revoke execute on function public.print_status(uuid) from public, anon;
grant execute on function public.print_status(uuid) to authenticated;
