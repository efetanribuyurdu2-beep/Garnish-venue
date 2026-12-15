import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AllergenIcon } from "@/components/AllergenIcon";
import { LogoMark } from "@/core/components/Logo";
import { PrintBar } from "@/components/PrintBar";
import { ingredientById } from "@/core/data/ingredients";
import { factsOf, itemFacts, zeroRecipe } from "@/lib/facts";
import "@/lib/library";
import { brandLang, isLang, LANG, locale, money, nameLang, percent, pick, tx } from "@/lib/i18n";
import { allergenById } from "@/lib/allergens";
import { isAtelierLine } from "@/lib/atelier";
import { qrSvg } from "@/lib/qr";
import { HEAD } from "@/lib/worldMenu";
import { siteOrigin } from "@/lib/siteUrl";
import type { MenuLang } from "@/core/types";
import { draftParam, getVenueMenu } from "@/repo";

type Params = Promise<{ venue: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Search }): Promise<Metadata> {
  const m = await getVenueMenu((await params).venue, draftParam((await searchParams).taslak));
  return m ? { title: `${m.venue.name} · Basılı menü`, robots: m.draft ? { index: false, follow: false } : undefined } : {};
}

/** venues from the database (demo bars are not: nothing to record) */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const T = {
  tr: { menu: "Menü", inside: "İçindekiler", zero: "Alkolsüz", allergens: "Alerjenler", valid: "Fiyatlar {d} tarihinden itibaren geçerlidir.", estimate: "Alkol oranı ve enerji değerleri tarifinden hesaplanmış tahminlerdir. Alerjenler hakkında personelimize danışabilirsiniz.", online: "Menünün tamamı, fotoğraflar ve alkolsüz seçenekler için okutun", none: "Bildirilmesi gereken alerjen yok", checked: "İçindekiler ve alerjen bilgileri işletme tarafından doğrulanmıştır (son doğrulama {d}).", atelier: "Tarif misafirin: alkol, enerji ve alerjenler seçilen şişelere göre değişir; personelimize danışın." },
  en: { menu: "Menu", inside: "Ingredients", zero: "Alcohol-free", allergens: "Allergens", valid: "Prices valid from {d}.", estimate: "Strength and energy are estimates calculated from the recipe. Please ask our staff about allergens.", online: "Scan for the full menu, photographs and alcohol-free options", none: "No declarable allergens", checked: "Ingredients and allergens confirmed by the venue (last confirmed {d}).", atelier: "The guest's own recipe: strength, energy and allergens depend on the bottles chosen; please ask our staff." },
  ru: { menu: "Меню", inside: "Состав", zero: "Без алкоголя", allergens: "Аллергены", valid: "Цены действительны с {d}.", estimate: "Крепость и энергетическая ценность рассчитаны по рецепту и являются приблизительными. Об аллергенах спросите наш персонал.", online: "Отсканируйте, чтобы открыть всё меню, фотографии и безалкогольные варианты", none: "Аллергенов, подлежащих указанию, нет", checked: "Состав и аллергены подтверждены заведением (последняя проверка {d}).", atelier: "Рецепт гостя: крепость, энергия и аллергены зависят от выбранных бутылок; спросите наш персонал." },
  de: { menu: "Karte", inside: "Zutaten", zero: "Alkoholfrei", allergens: "Allergene", valid: "Preise gültig ab {d}.", estimate: "Alkoholgehalt und Energie sind aus dem Rezept berechnete Schätzungen. Bitte fragen Sie unser Personal nach Allergenen.", online: "Scannen für die ganze Karte, Fotos und alkoholfreie Varianten", none: "Keine deklarationspflichtigen Allergene", checked: "Zutaten und Allergene vom Betrieb bestätigt (zuletzt am {d}).", atelier: "Das eigene Rezept des Gastes: Alkoholgehalt, Energie und Allergene hängen von den gewählten Flaschen ab; bitte fragen Sie unser Personal." },
  ar: { menu: "القائمة", inside: "المكونات", zero: "بدون كحول", allergens: "مسببات الحساسية", valid: "الأسعار سارية اعتبارًا من {d}.", estimate: "نسبة الكحول والطاقة تقديرات محسوبة من الوصفة. يُرجى سؤال فريقنا عن مسببات الحساسية.", online: "امسح الرمز للقائمة الكاملة والصور والخيارات الخالية من الكحول", none: "لا توجد مسببات حساسية يلزم التصريح بها", checked: "أكّد المكان المكونات ومسببات الحساسية (آخر تأكيد {d}).", atelier: "وصفة الضيف الخاصة: الكحول والطاقة ومسببات الحساسية تتوقف على الزجاجات المختارة؛ يُرجى سؤال فريقنا." },
  fr: { menu: "Carte", inside: "Ingrédients", zero: "Sans alcool", allergens: "Allergènes", valid: "Prix valables à partir du {d}.", estimate: "Le degré d'alcool et la valeur énergétique sont des estimations calculées d'après la recette. Pour les allergènes, adressez-vous à notre équipe.", online: "Scannez pour la carte complète, les photos et les versions sans alcool", none: "Aucun allergène à déclarer", checked: "Ingrédients et allergènes confirmés par l'établissement (dernière vérification le {d}).", atelier: "La recette du client : degré, énergie et allergènes dépendent des bouteilles choisies ; adressez-vous à notre équipe." },
  es: { menu: "Carta", inside: "Ingredientes", zero: "Sin alcohol", allergens: "Alérgenos", valid: "Precios válidos desde el {d}.", estimate: "La graduación y la energía son estimaciones calculadas a partir de la receta. Consulte a nuestro personal sobre los alérgenos.", online: "Escanee para ver la carta completa, fotos y opciones sin alcohol", none: "Sin alérgenos de declaración obligatoria", checked: "Ingredientes y alérgenos confirmados por el local (última comprobación el {d}).", atelier: "La receta propia del cliente: graduación, energía y alérgenos dependen de las botellas elegidas; consulte a nuestro personal." },
};

/**
 * The printed price list the law asks for next to a QR menu: every drink with
 * its price (and alcohol-free price), full ingredients, strength, energy and
 * allergens, the allergen key, the legal notes, the date the prices apply
 * from, and a QR code back to the live menu. A4, dressed in the bar's world;
 * "light paper" saves ink on an office printer.
 */
export default async function PrintedMenu({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { venue: slug } = await params;
  const sp = await searchParams;
  const menu = await getVenueMenu(slug, draftParam(sp.taslak));
  if (!menu) notFound();
  const v = menu.venue;
  const lang: MenuLang = isLang(sp.lang) && v.languages.includes(sp.lang) ? sp.lang : "tr";
  const light = sp.kagit === "acik";
  // inside the panel's preview the panel has its own buttons: no toolbar
  const embedded = sp.gomulu === "1";
  const t = tx(T, lang);
  const origin = await siteOrigin();
  const qr = await qrSvg(`${origin}/v/${v.slug}${lang !== "tr" ? `?lang=${lang}` : ""}`);
  const today = new Date().toLocaleDateString(locale(lang), { day: "numeric", month: "long", year: "numeric" });

  const sections = [...menu.sections]
    .sort((a, b) => a.position - b.position)
    .map((s) => ({
      s,
      items: menu.items
        .filter((i) => i.sectionId === s.id && i.available)
        .sort((a, b) => a.position - b.position)
        .map((it) => {
          const f = itemFacts(it);
          const z = !f.simple && it.recipe && it.zeroPrice !== undefined && !f.zero ? factsOf(zeroRecipe(it.recipe), it.extraAllergens) : null;
          // cocktails: every ingredient; wine, beer, food…: what the bar wrote (grape, producer, ingredients)
          const inside = it.recipe && !f.simple
            ? it.recipe.parts.filter((p) => p.ml > 0).map((p) => pick(ingredientById(p.id)?.name, lang) || p.id).join(", ")
            : [pick(it.description, lang), it.details?.origin ? pick(it.details.origin, lang) : ""].filter(Boolean).join(" · ");
          return { it, f, z, inside, food: it.kind === "food" };
        }),
    }))
    .filter((x) => x.items.length);
  const legend = [...new Set(sections.flatMap((x) => x.items.flatMap((i) => [...i.f.allergens, ...(i.z?.allergens ?? [])])))];
  const count = sections.reduce((n, x) => n + x.items.length, 0);
  // the bar confirmed every line on the list (0007): say so, with the latest date
  const lines = sections.flatMap((x) => x.items.map((i) => i.it));
  const checked = lines.length > 0 && lines.every((i) => i.checkedAt) ? lines.map((i) => i.checkedAt!).sort().at(-1) : undefined;
  const checkedOn = checked && new Date(checked).toLocaleDateString(locale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
  const href = (l: MenuLang, paperLight: boolean) => {
    const p = new URLSearchParams();
    if (l !== "tr") p.set("lang", l);
    if (paperLight) p.set("kagit", "acik");
    if (menu.draft) p.set("taslak", menu.draft.token);
    if (embedded) p.set("gomulu", "1");
    const s = p.toString();
    return s ? `?${s}` : `/yazdir/${v.slug}`;
  };

  return (
    <div className={`pr${light ? " pr-light" : ""}${embedded ? " pr-embedded" : ""}`} data-world={v.world} data-palette={v.palette ?? "noir"}>
      {/* the page background follows the world on paper too */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.dataset.world=${JSON.stringify(v.world)};document.documentElement.dataset.palette=${JSON.stringify(v.palette ?? "noir")};document.documentElement.classList.toggle("pr-light-root",${light});` }} />
      {!embedded && (
      <PrintBar title={`${v.name} · basılı menü`} back="/panel" record={UUID.test(v.id) ? { venueId: v.id, lang, paper: light ? "light" : "world" } : undefined}>
        <Link className={`chip${!light ? " on" : ""}`} href={href(lang, false)} replace>
          Dünyanın renkleri
        </Link>
        <Link className={`chip${light ? " on" : ""}`} href={href(lang, true)} replace>
          Açık kâğıt (mürekkep dostu)
        </Link>
        {v.languages.length > 1 &&
          v.languages.map((l) => (
            <Link key={l} className={`chip${l === lang ? " on" : ""}`} href={href(l, light)} lang={l} replace>
              {LANG[l].native}
            </Link>
          ))}
      </PrintBar>
      )}
      {menu.draft && !embedded && (
        <p className="pr-draft" role="note">
          <strong>Taslak</strong> Menü henüz yayında değil. Basabilirsiniz; üzerindeki QR kod menü yayına alındığında açılır.
        </p>
      )}

      <article className={`pr-doc${count > 12 ? " two" : ""}`} lang={lang} dir={LANG[lang].dir}>
        <span className="pr-frame" aria-hidden>
          <span className="wm-corner tl" />
          <span className="wm-corner tr" />
          <span className="wm-corner bl" />
          <span className="wm-corner br" />
        </span>
        <header className="pr-head">
          <span className="pr-emblem" aria-hidden />
          <p className="pr-kicker" lang={brandLang(pick(v.tagline, lang) || pick(HEAD[v.world].kicker, lang))}>
            {pick(v.tagline, lang) || pick(HEAD[v.world].kicker, lang)}
          </p>
          <h1 lang={brandLang(v.name)}>{v.name}</h1>
          <p className="pr-sub">{t.menu}</p>
          <span className="pr-band" aria-hidden />
        </header>

        <div className="pr-body">
          {sections.map(({ s, items }) => (
            <section key={s.id} className="pr-section">
              <h2>{pick(s.title, lang)}</h2>
              {s.note && <p className="pr-note">{pick(s.note, lang)}</p>}
              {items.map(({ it, f, z, inside, food }) => (
                <div key={it.id} className="pr-item">
                  <div className="pr-row">
                    <span className="pr-name" lang={nameLang(it.name)}>
                      {pick(it.name, lang)}
                    </span>
                    <span className="pr-leader" aria-hidden />
                    <span className="pr-price">{money(it.price, v.currency, lang)}</span>
                  </div>
                  {inside && (
                    <p className="pr-inside">
                      {!f.simple || food ? <span>{t.inside}: </span> : null}
                      {inside}
                    </p>
                  )}
                  {isAtelierLine(it) ? (
                    <p className="pr-meta">
                      <span>{t.atelier}</span>
                    </p>
                  ) : (
                  <p className="pr-meta">
                    {!food && <span>{f.zero ? "0%" : percent(f.abv, lang)}</span>}
                    {f.kcalKnown && f.kcal > 0 && <span>{f.kcal < 5 ? "< 5" : `≈ ${f.kcal}`} kcal</span>}
                    {it.details?.serving ? <span>{pick(it.details.serving, lang)}</span> : f.volume > 0 && <span>{f.volume} {food ? "g" : "ml"}</span>}
                    {f.allergens.length > 0 && (
                      <span className="pr-al">
                        {f.allergens.map((a) => (
                          <AllergenIcon key={a} id={a} size={13} />
                        ))}
                      </span>
                    )}
                  </p>
                  )}
                  {it.details?.alt && (
                    <div className="pr-row pr-zero">
                      <span>{pick(it.details.alt.label, lang)}</span>
                      <span className="pr-leader" aria-hidden />
                      <span className="pr-price">{money(it.details.alt.price, v.currency, lang)}</span>
                    </div>
                  )}
                  {z && it.zeroPrice !== undefined && (
                    <div className="pr-row pr-zero">
                      <span>
                        {t.zero} · {z.kcal < 5 ? "< 5" : `≈ ${z.kcal}`} kcal
                      </span>
                      <span className="pr-leader" aria-hidden />
                      <span className="pr-price">{money(it.zeroPrice, v.currency, lang)}</span>
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>

        <footer className="pr-foot">
          <div className="pr-legend">
            <h3>{t.allergens}</h3>
            {legend.length ? (
              <ul>
                {legend.map((a) => (
                  <li key={a}>
                    <AllergenIcon id={a} size={14} /> {pick(allergenById(a)?.name, lang)}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{t.none}</p>
            )}
            {v.serviceNote && <p className="pr-legal">{pick(v.serviceNote, lang)}</p>}
            {checkedOn && <p className="pr-legal pr-checked">✓ {t.checked.replace("{d}", checkedOn)}</p>}
            <p className="pr-legal">{t.estimate}</p>
            <p className="pr-legal">
              <strong>{t.valid.replace("{d}", today)}</strong>
            </p>
          </div>
          <div className="pr-qr">
            <span className="pr-qr-code" dangerouslySetInnerHTML={{ __html: qr }} />
            <span>{t.online}</span>
          </div>
        </footer>
        <p className="pr-house">{pick(v.footer, lang) || pick(HEAD[v.world].foot, lang)}</p>
        <p className="pr-made">
          <LogoMark size={14} /> Garnish
        </p>
      </article>
    </div>
  );
}
