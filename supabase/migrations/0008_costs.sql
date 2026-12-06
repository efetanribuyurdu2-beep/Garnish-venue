-- Garnish Venue · cost and margin
-- What the bar pays for its bottles, and what each line costs to pour, so the panel can show
-- the pour cost (maliyet oranı) of every drink against its price, and suggest a price when
-- costs rise. Private to owners and managers: guests and staff never read any of it.
--   venue_finance     the bar's VAT rates, target pour cost, a fixed extra per cocktail
--   ingredient_costs  a bottle's size and price per ingredient (or a price per use, for herbs by the handful)
--   item_costs        the cost of a serving for lines without a recipe (wine, beer, food…) and its second size
-- Safe to run more than once.

create table if not exists public.venue_finance (
  venue_id    uuid primary key references public.venues on delete cascade,
  -- prices on the menu include VAT; the pour cost is measured on the price without it
  vat_alcohol numeric(4,1) not null default 20 check (vat_alcohol between 0 and 50),
  vat_other   numeric(4,1) not null default 10 check (vat_other between 0 and 50),
  target      numeric(4,1) not null default 22 check (target between 5 and 80),
  -- kuruş added to every cocktail: garnish, ice, straw
  extra       int not null default 0 check (extra between 0 and 1000000),
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid() references auth.users on delete set null
);

create table if not exists public.ingredient_costs (
  venue_id      uuid not null references public.venues on delete cascade,
  ingredient_id text not null check (ingredient_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  unit_ml       int check (unit_ml between 1 and 20000),
  unit_price    int check (unit_price between 0 and 100000000),
  -- per drink, for what a recipe takes by the handful (mint) rather than by the ml
  use_price     int check (use_price between 0 and 10000000),
  updated_at    timestamptz not null default now(),
  updated_by    uuid default auth.uid() references auth.users on delete set null,
  primary key (venue_id, ingredient_id)
);

create table if not exists public.item_costs (
  item_id    uuid primary key references public.menu_items on delete cascade,
  venue_id   uuid not null references public.venues on delete cascade,
  cost       int check (cost between 0 and 100000000),
  alt_cost   int check (alt_cost between 0 and 100000000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users on delete set null
);
create index if not exists item_costs_venue on public.item_costs (venue_id);

-- who changed it last, and when
create or replace function public.touch_cost() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists venue_finance_touch on public.venue_finance;
create trigger venue_finance_touch before insert or update on public.venue_finance for each row execute function public.touch_cost();
drop trigger if exists ingredient_costs_touch on public.ingredient_costs;
create trigger ingredient_costs_touch before insert or update on public.ingredient_costs for each row execute function public.touch_cost();
drop trigger if exists item_costs_touch on public.item_costs;
create trigger item_costs_touch before insert or update on public.item_costs for each row execute function public.touch_cost();

alter table public.venue_finance enable row level security;
alter table public.ingredient_costs enable row level security;
alter table public.item_costs enable row level security;

drop policy if exists finance_owners on public.venue_finance;
create policy finance_owners on public.venue_finance for all
  using (public.is_member(venue_id, '{owner,manager}')) with check (public.is_member(venue_id, '{owner,manager}'));
drop policy if exists ingredient_costs_owners on public.ingredient_costs;
create policy ingredient_costs_owners on public.ingredient_costs for all
  using (public.is_member(venue_id, '{owner,manager}')) with check (public.is_member(venue_id, '{owner,manager}'));
-- a line's cost belongs to the line's own venue
drop policy if exists item_costs_owners on public.item_costs;
create policy item_costs_owners on public.item_costs for all
  using (public.is_member(venue_id, '{owner,manager}'))
  with check (public.is_member(venue_id, '{owner,manager}')
              and exists (select 1 from public.menu_items i where i.id = item_id and i.venue_id = item_costs.venue_id));

revoke all on public.venue_finance, public.ingredient_costs, public.item_costs from anon;
