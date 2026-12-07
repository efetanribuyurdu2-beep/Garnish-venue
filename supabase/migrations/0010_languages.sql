-- 0010 · More guest languages: Russian, German, Arabic, French and Spanish beside Turkish and English.
-- Texts stay in the same jsonb columns ({"tr": …, "en": …, "ru": …}); a missing language falls back to
-- English in the app. This widens the checks that named only tr and en. Safe to paste more than once.

-- a bar's languages: known ones only, at least one, Turkish first is not required (the first is the default)
alter table public.venues drop constraint if exists venues_languages_known;
alter table public.venues add constraint venues_languages_known
  check (cardinality(languages) between 1 and 7 and languages <@ array['tr', 'en', 'ru', 'de', 'ar', 'fr', 'es']::text[]);

-- a printed list may be in any of them
alter table public.print_runs drop constraint if exists print_runs_lang_check;
alter table public.print_runs add constraint print_runs_lang_check check (lang in ('tr', 'en', 'ru', 'de', 'ar', 'fr', 'es'));

-- analytics: the language a guest read the menu in
alter table public.menu_events drop constraint if exists menu_events_lang_check;
alter table public.menu_events add constraint menu_events_lang_check check (lang in ('tr', 'en', 'ru', 'de', 'ar', 'fr', 'es'));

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
         case when e->>'l' in ('tr', 'en', 'ru', 'de', 'ar', 'fr', 'es') then e->>'l' end,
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
