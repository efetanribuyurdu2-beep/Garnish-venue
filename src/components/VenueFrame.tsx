import Link from "next/link";
import type { Venue } from "@/domain/types";
import type { MenuLang, WorldId } from "@/core/types";
import { brandLang, dir, LANG, locale, pick, t } from "@/lib/i18n";
import { Fonts } from "./Fonts";
import { LogoMark } from "@/core/components/Logo";
import { WorldBackdrop } from "./WorldBackdrop";


/** The venue's world around every guest page: tokens, wall, language switch and the house notes. */
export function VenueFrame({
  venue,
  world,
  lang,
  path,
  keep,
  children,
  demo,
  illustrative,
  draft,
  counted,
}: {
  venue: Venue;
  world: WorldId;
  lang: MenuLang;
  path: string; // current path, for the language links
  keep: Record<string, string>; // query params to keep (world preview)
  children: React.ReactNode;
  /** some photos on this menu are look-alikes: say so in the footer */
  illustrative?: boolean;
  /** demo bars: the bars of the worlds before and after, to walk between them */
  demo?: { prev: { slug: string; name: string }; next: { slug: string; name: string } };
  /** opened through a draft preview link: say that guests cannot see it yet */
  draft?: { until: string };
  /** a real bar's page, counted anonymously (src/lib/tally.ts): say so */
  counted?: boolean;
}) {
  const q = (l: MenuLang) => "?" + new URLSearchParams({ ...keep, lang: l }).toString();
  const until = draft && new Date(draft.until).toLocaleDateString(locale(lang), { day: "numeric", month: "long", timeZone: "Europe/Istanbul" });
  return (
    <div className="venue" data-world={world} data-palette={venue.palette ?? "noir"} lang={lang} dir={dir(lang)}>
      <Fonts worlds={[world]} lang={lang} />
      <WorldBackdrop world={world} />
      {draft && (
        <p className="venue-draft" role="note">
          <strong>{t("draftTitle", lang)}</strong>
          <span>
            {t("draftBody", lang).replace("{d}", until || "")}
          </span>
        </p>
      )}
      {demo && (
        <nav className="venue-demo" aria-label={t("otherWorlds", lang)}>
          <Link href={`/v/${demo.prev.slug}`} lang={brandLang(demo.prev.name)}>
            ‹ {demo.prev.name}
          </Link>
          <Link href="/dunyalar" className="venue-demo-all">
            {t("nineWorlds", lang)}
          </Link>
          <Link href={`/v/${demo.next.slug}`} lang={brandLang(demo.next.name)}>
            {demo.next.name} ›
          </Link>
        </nav>
      )}
      <header className="venue-bar">
        {demo ? (
          <Link href="/" className="venue-home" aria-label="Garnish Venue">
            <LogoMark size={22} />
          </Link>
        ) : (
          <span className="venue-city">{venue.city}</span>
        )}
        {venue.languages.length === 2 && (
          <nav className="venue-langs" aria-label={t("language", lang)}>
            {venue.languages.map((l) => (
              <Link key={l} href={path + q(l)} className={l === lang ? "on" : ""} aria-current={l === lang ? "true" : undefined} lang={l} title={LANG[l].native} replace>
                {LANG[l].code}
              </Link>
            ))}
          </nav>
        )}
        {venue.languages.length > 2 && (
          // many languages: one button that opens the list, each language in its own name (no script needed)
          <details className="venue-langmenu">
            <summary aria-label={`${t("language", lang)}: ${LANG[lang].native}`}>
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9s1.2-6.4 3.8-9z" />
              </svg>
              {LANG[lang].code}
            </summary>
            <nav aria-label={t("language", lang)}>
              {venue.languages.map((l) => (
                <Link key={l} href={path + q(l)} className={l === lang ? "on" : ""} aria-current={l === lang ? "true" : undefined} lang={l} dir={dir(l)} replace>
                  {LANG[l].native}
                </Link>
              ))}
            </nav>
          </details>
        )}
      </header>
      <main className="venue-main">{children}</main>
      <footer className="venue-foot">
        {venue.serviceNote && <p>{pick(venue.serviceNote, lang)}</p>}
        <p>{t("estimate", lang)}</p>
        <p>{t("printed", lang)}</p>
        {counted && <p>{t("counted", lang)}</p>}
        {illustrative && <p>{t("photosIllustrative", lang)}</p>}
        <a className="venue-powered" href="/" aria-label="Garnish">
          <LogoMark size={22} /> {t("poweredBy", lang)}
        </a>
      </footer>
    </div>
  );
}
