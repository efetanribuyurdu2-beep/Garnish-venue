import type { Metadata } from "next";
import { AllergenIcon } from "@/components/AllergenIcon";
import { ItemVisual } from "@/components/ItemVisual";
import { DrinkPhoto } from "@/components/DrinkPhoto";
import { Tally } from "@/components/Tally";
import { GuestMenu } from "@/components/GuestMenu";
import { GuestDock } from "@/components/GuestDock";
import { Recommender } from "@/components/Recommender";
import { demoNeighbours } from "@/repo/demo";
import { VenueFrame } from "@/components/VenueFrame";
import { worldById } from "@/core/data/worlds";
import { brandLang, LANG, pick, t } from "@/lib/i18n";
import { loadVenue, metaMenu, type Search } from "@/lib/venuePage";
import { menuView } from "@/lib/view";
import { HEAD, JA_SECTIONS } from "@/lib/worldMenu";

type Params = Promise<{ venue: string }>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Search }): Promise<Metadata> {
  const { menu: m, robots } = await metaMenu((await params).venue, searchParams);
  return m ? { title: `${m.venue.name} · ${t("menu", m.venue.languages[0])}`, description: pick(m.venue.tagline, m.venue.languages[0]), robots } : {};
}

export default async function VenuePage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { venue: slug } = await params;
  const { menu, lang, world, keep, query, track } = await loadVenue(slug, searchParams);
  const v = menu.venue;
  const w = worldById(world);
  const sections = menuView(menu, lang, world);
  const other = v.languages.find((l) => l !== lang);
  const cocktails = sections.reduce((n, s) => n + s.items.filter((i) => i.profile).length, 0);
  // the bar offers the Atelier when its "your own cocktail" line is on the menu
  const atelierHref = sections.some((s) => s.items.some((i) => i.atelier)) ? `/v/${v.slug}/atelier${query}` : undefined;
  const head = HEAD[world];
  // the bar's photograph when there is one, otherwise the glass, drawn here on the server
  const byId = new Map(menu.items.map((it) => [it.id, it]));
  const thumbs = Object.fromEntries(
    sections.flatMap((s) =>
      s.items.map((i) => {
        const photo = byId.get(i.id)?.photo;
        const [w, h] = i.featured ? [104, 132] : [64, 80];
        return [
          i.id,
          photo ? (
            <DrinkPhoto key={i.id} photo={photo} w={w} h={h} lang={lang} name={i.name} className="dp-thumb" />
          ) : (
            <ItemVisual key={i.id} item={byId.get(i.id)!} world={world} size={i.featured ? 96 : 56} uid={`t-${i.slug}`} />
          ),
        ];
      }),
    ),
  );
  // the key covers both versions of each drink: with "alcohol-free only" the menu shows the 0% recipe's allergens
  const legend = [...new Map(sections.flatMap((s) => s.items.flatMap((i) => [...i.allergens, ...(i.zeroVersion?.allergens ?? [])].map((a) => [a.id, a] as const)))).values()];
  return (
    <VenueFrame venue={v} world={world} lang={lang} path={`/v/${v.slug}`} keep={keep} demo={demoNeighbours(slug)} illustrative={menu.items.some((i) => i.photo?.illustrative)} draft={menu.draft} counted={track}>
      {track && <Tally slug={v.slug} base={`/v/${v.slug}`} lang={lang} page="menu" />}
      <div className={`wmenu wmenu-${world}`}>
        <article className="wm-card gm-card">
          <span className="wm-corner tl" aria-hidden />
          <span className="wm-corner tr" aria-hidden />
          <span className="wm-corner bl" aria-hidden />
          <span className="wm-corner br" aria-hidden />
          <header className="wm-head">
            <span className="wm-emblem" aria-hidden />
            <p className="wm-kicker" lang={brandLang(pick(v.tagline, lang) || pick(head.kicker, lang))}>
              {pick(v.tagline, lang) || pick(head.kicker, lang)}
            </p>
            <h1 className="wm-title" lang={brandLang(v.name)}>
              {v.name}
            </h1>
            <p className="wm-greeting">{pick(w.greeting, lang)}</p>
          </header>
          <Recommender sections={sections} lang={lang} base={`/v/${v.slug}`} query={query} />
          <GuestMenu
            sections={sections}
            thumbs={thumbs}
            base={`/v/${v.slug}`}
            world={world}
            jaSections={world === "sakura" ? JA_SECTIONS : undefined}
            query={query}
            atelierHref={atelierHref}
            text={{
              prefs: t("prefs", lang),
              zeroOnly: t("zeroOnly", lang),
              avoid: t("avoid", lang),
              avoidHint: t("avoidHint", lang),
              bigText: t("bigText", lang),
              none: t("none", lang),
              zeroAlso: t("zeroAlso", lang),
              allergens: t("allergens", lang),
              clear: t("clear", lang),
              done: t("done", lang),
              chosen: t("chosen", lang),
              close: t("close", lang),
              without: t("without", lang),
              design: t("startDesign", lang),
            }}
          />
          {legend.length > 0 && (
            <dl className="gm-legend" aria-label={t("allergens", lang)}>
              {legend.map((a) => (
                <div key={a.id}>
                  <dt>
                    <AllergenIcon id={a.id} size={16} />
                  </dt>
                  <dd>{a.name}</dd>
                </div>
              ))}
            </dl>
          )}
          {head.markNote && <p className="gm-marknote">{pick(head.markNote, lang)}</p>}
          {(v.footer || head.foot) && (
            <footer className="wm-foot">
              {world === "sakura" && (
                <span className="wm-hanko" aria-hidden>
                  花見
                </span>
              )}
              <p>{pick(v.footer, lang) || pick(head.foot, lang)}</p>
            </footer>
          )}
        </article>
      </div>
      <GuestDock
        lang={lang}
        suggest={cocktails >= 3}
        atelierHref={atelierHref}
        langHref={other ? `/v/${v.slug}?${new URLSearchParams({ ...keep, lang: other })}` : undefined}
        langLabel={other && LANG[other].code}
        langMenu={v.languages.length > 2}
      />
    </VenueFrame>
  );
}
