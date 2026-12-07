"use client";

import { LANG } from "@/lib/i18n";

import { useEffect, useMemo, useState } from "react";
import { AllergenIcon } from "@/components/AllergenIcon";
import { allergenById } from "@/lib/allergens";
import { MOODS } from "@/lib/moods";
import { loadStats, type VenueStats, type Workspace } from "@/lib/panel/db";

/**
 * Analiz: how guests use the bar's menu, counted anonymously on its guest pages (src/lib/tally.ts,
 * 0009_analytics.sql). Owners and managers. Everything is computed by venue_stats() on the server;
 * here it is only laid out: a summary, visits by day, the hours of the week, the drinks (and the ones
 * nobody opens), tables, languages and what guests asked for.
 */

const PERIODS = [
  [7, "7 gün"],
  [30, "30 gün"],
  [90, "90 gün"],
] as const;
const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const DAY_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const FRAME: Record<string, string> = { sour: "Sour", daisy: "Daisy", martini: "Martini", oldfashioned: "Old Fashioned", highball: "Highball", spritz: "Spritz" };
const LANG_TR: Record<string, string> = Object.fromEntries(Object.entries(LANG).map(([k, v]) => [k, v.tr]));

const n = (x: number) => x.toLocaleString("tr-TR");
const share = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const istanbulDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const dayLabel = (iso: string, long = false) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("tr-TR", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });

function prefLabel(p: string) {
  if (p === "zero") return { icon: null, text: "Yalnızca alkolsüz" };
  if (p === "large") return { icon: null, text: "Büyük yazı" };
  const a = allergenById(p);
  return { icon: a ? <AllergenIcon id={a.id} size={16} /> : null, text: a ? `${a.name.tr} olmasın` : p };
}

export function AnalyticsTab({ ws }: { ws: Workspace }) {
  const [days, setDays] = useState<number>(30);
  const [stats, setStats] = useState<VenueStats | null | false | undefined>(undefined);
  const id = ws.venue.id;
  useEffect(() => {
    let live = true;
    setStats(undefined);
    loadStats(id, days).then(
      (s) => live && setStats(s ?? false),
      () => live && setStats(null),
    );
    return () => {
      live = false;
    };
  }, [id, days]);

  return (
    <div className="pn-analytics">
      <header className="an-head">
        <div>
          <p className="pn-eyebrow">Misafirler menünüzü nasıl kullanıyor</p>
          <h2>Analiz</h2>
        </div>
        <div className="pn-seg" role="group" aria-label="Dönem">
          {PERIODS.map(([d, label]) => (
            <button key={d} className={days === d ? "on" : ""} aria-pressed={days === d} onClick={() => setDays(d)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      {!ws.venue.published && <p className="pn-msg">Menünüz henüz yayında değil. Sayım, menü yayına alınınca ilk misafirle başlar; taslak önizlemeler sayılmaz.</p>}
      {stats === undefined && <div className="pn-card an-wait" aria-busy="true">Sayılar hazırlanıyor…</div>}
      {stats === false && (
        <div className="pn-card">
          <h2>Henüz hazır değil</h2>
          <p className="pn-hint">Analiz için veritabanında bir güncelleme gerekiyor (0009). Uygulandığında bu sekme kendiliğinden açılır.</p>
        </div>
      )}
      {stats === null && <p className="pn-msg err">Sayılar şu an okunamadı. Birazdan tekrar deneyin.</p>}
      {stats && (stats.first ? <Report ws={ws} s={stats} /> : <NoVisits />)}
      <p className="an-privacy">
        Sayım anonimdir: misafirin adı, telefonu, IP adresi ya da çerezi tutulmaz. Bir ziyaret, aynı tarayıcı sekmesinde menüye bakılan süredir; ertesi gün gelen aynı misafir yeni bir ziyarettir. Masa numarası, masa kartındaki QR koddan gelir.
      </p>
    </div>
  );
}

function NoVisits() {
  return (
    <div className="pn-card an-none">
      <h2>İlk misafiri bekliyoruz</h2>
      <p className="pn-hint">Misafirler menünüzü açtıkça burada görecekleriniz:</p>
      <ul>
        <li>Kaç kişi menüye baktı, kaçı masadaki QR kodla geldi</li>
        <li>Hangi gün ve saatlerde menünüz okunuyor</li>
        <li>En çok bakılan içkiler, hiç açılmayanlar</li>
        <li>Masalar, diller, alkolsüz ve alerjen tercihleri, "Bana öner" ve Atelier</li>
      </ul>
      <p className="pn-hint">Masa kartlarını Basılı menü &amp; QR sekmesinden basın: her kart kendi masa numarasıyla gelir.</p>
    </div>
  );
}

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return <small>önceki dönemle karşılaştırma yok</small>;
  const d = Math.round(((now - before) / before) * 100);
  return (
    <small className={d > 0 ? "an-up" : d < 0 ? "an-down" : undefined}>
      {d > 0 ? "▲" : d < 0 ? "▼" : "•"} önceki döneme göre {d > 0 ? "+" : ""}
      {d}%
    </small>
  );
}

function Report({ ws, s }: { ws: Workspace; s: VenueStats }) {
  const names = useMemo(() => new Map(ws.items.map((i) => [i.id, i.name.tr])), [ws.items]);
  const unseen = useMemo(() => {
    const seen = new Set(s.items.map((i) => i.item));
    return ws.items.filter((i) => i.available && !(i.kind === "other" && i.details?.style === "atelier") && !seen.has(i.id));
  }, [ws.items, s.items]);
  const counted = ws.items.filter((i) => i.available && !(i.kind === "other" && i.details?.style === "atelier")).length;
  const items = s.items.filter((i) => names.has(i.item));
  const tables = s.tables;
  const langs = s.langs;
  const langTotal = langs.reduce((a, l) => a + l.visits, 0);

  return (
    <>
      <section className="pn-card pn-cost-summary an-summary" aria-label="Özet">
        <div className="pn-stat">
          <span>Ziyaret</span>
          <strong>{n(s.visits)}</strong>
          <Delta now={s.visits} before={s.prev.visits} />
        </div>
        <div className="pn-stat">
          <span>QR ile gelen</span>
          <strong>%{share(s.qr, s.visits)}</strong>
          <small>{n(s.qr)} ziyaret masadaki koddan</small>
        </div>
        <div className="pn-stat">
          <span>İçki sayfası</span>
          <strong>{n(s.views)}</strong>
          <small>ziyaretlerin %{share(s.viewers, s.visits)}'i bir içki açtı</small>
        </div>
        <div className="pn-stat">
          <span>Hiç açılmayan</span>
          <strong>{n(unseen.length)}</strong>
          <small>menüdeki {n(counted)} satırdan</small>
        </div>
      </section>

      <Daily s={s} />
      <Heat s={s} />

      <section className="pn-card">
        <p className="pn-eyebrow">İçkiler</p>
        <h2>En çok bakılanlar</h2>
        {items.length ? (
          <ol className="an-bars">
            {items.slice(0, 12).map((i) => (
              <li key={i.item}>
                <span className="an-bar-name">{names.get(i.item)}</span>
                <span className="an-bar-track" aria-hidden>
                  <span className="an-bar" style={{ width: `${(i.views / items[0].views) * 100}%` }} />
                </span>
                <span className="an-bar-value">
                  {n(i.views)}
                  {i.zero > 0 && <em title="Alkolsüz sürümüne bakılma"> · 0% {n(i.zero)}</em>}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="pn-hint">Bu dönemde henüz bir içki sayfası açılmadı.</p>
        )}
        {unseen.length > 0 && (
          <div className="an-unseen">
            <h3>Bu dönemde hiç açılmayanlar</h3>
            <p className="pn-hint">Bir fotoğraf ya da daha çekici bir açıklama işe yarayabilir; uzun süre kimse bakmıyorsa menüden çıkarmayı düşünebilirsiniz.</p>
            <ul className="an-chips">
              {unseen.slice(0, 24).map((i) => (
                <li key={i.id}>
                  <a href={`/panel/${ws.venue.id}/icki/${i.id}`}>{i.name.tr}</a>
                </li>
              ))}
              {unseen.length > 24 && <li className="an-more">ve {n(unseen.length - 24)} satır daha</li>}
            </ul>
          </div>
        )}
      </section>

      <div className="an-grid">
        <section className="pn-card">
          <p className="pn-eyebrow">Masalar</p>
          <h2>QR ile gelen ziyaretler</h2>
          {tables.length ? (
            <ol className="an-bars an-bars-tight">
              {tables.slice(0, 12).map((t) => (
                <li key={t.table}>
                  <span className="an-bar-name">Masa {t.table}</span>
                  <span className="an-bar-track" aria-hidden>
                    <span className="an-bar" style={{ width: `${(t.visits / tables[0].visits) * 100}%` }} />
                  </span>
                  <span className="an-bar-value">{n(t.visits)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="pn-hint">Henüz masa kartından gelen yok. Kartlarda her masanın kendi numarası var; okutulunca burada görünür.</p>
          )}
        </section>
        <section className="pn-card">
          <p className="pn-eyebrow">Diller</p>
          <h2>Menüyü hangi dilde okudular</h2>
          {langTotal && langs.length > 3 ? (
            // many languages: one bar each, longest first (a split of seven greys would not read)
            <ol className="an-bars an-bars-tight">
              {langs.map((l) => (
                <li key={l.lang}>
                  <span className="an-bar-name">{LANG_TR[l.lang] ?? l.lang}</span>
                  <span className="an-bar-track" aria-hidden>
                    <span className="an-bar" style={{ width: `${(l.visits / Math.max(...langs.map((x) => x.visits))) * 100}%` }} />
                  </span>
                  <span className="an-bar-value">%{share(l.visits, langTotal)}</span>
                </li>
              ))}
            </ol>
          ) : langTotal ? (
            <>
              <div className="an-split" role="img" aria-label={langs.map((l) => `${LANG_TR[l.lang] ?? l.lang} %${share(l.visits, langTotal)}`).join(", ")}>
                {langs.map((l, k) => (
                  <span key={l.lang} className={`an-split-part an-split-${k}`} style={{ flexGrow: l.visits }} />
                ))}
              </div>
              <ul className="an-legend">
                {langs.map((l, k) => (
                  <li key={l.lang}>
                    <span className={`an-swatch an-split-${k}`} aria-hidden /> {LANG_TR[l.lang] ?? l.lang} <strong>%{share(l.visits, langTotal)}</strong> <small>{n(l.visits)} ziyaret</small>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="pn-hint">Henüz yok.</p>
          )}
        </section>
      </div>

      <section className="pn-card">
        <p className="pn-eyebrow">Misafirler ne istedi</p>
        <h2>Tercihler, öneriler ve Atelier</h2>
        <div className="an-asks">
          <div>
            <h3>Tercihler</h3>
            {s.prefs.length ? (
              <ul className="an-list">
                {s.prefs.map((p) => {
                  const l = prefLabel(p.pref);
                  return (
                    <li key={p.pref}>
                      <span>
                        {l.icon} {l.text}
                      </span>
                      <strong>{n(p.visits)}</strong>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="pn-hint">Kimse bir tercih açmadı.</p>
            )}
          </div>
          <div>
            <h3>"Bana öner"</h3>
            {s.moods.length ? (
              <ul className="an-list">
                {s.moods.map((m) => (
                  <li key={m.mood}>
                    <span>{MOODS.find((x) => x.id === m.mood)?.name.tr ?? m.mood}</span>
                    <strong>{n(m.n)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pn-hint">Henüz kullanılmadı.</p>
            )}
          </div>
          <div>
            <h3>Atelier</h3>
            <ul className="an-list">
              <li>
                <span>Atelier'e giren ziyaret</span>
                <strong>{n(s.atelier.visits)}</strong>
              </li>
              <li>
                <span>Barmene gösterilen tarif</span>
                <strong>{n(s.atelier.shown)}</strong>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

/** Visits by day: one column per day of the period, the empty days included. */
function Daily({ s }: { s: VenueStats }) {
  const [hover, setHover] = useState<number | null>(null);
  const days = useMemo(() => {
    const by = new Map(s.daily.map((d) => [d.day, d]));
    const out: { day: string; visits: number; views: number }[] = [];
    const now = Date.now();
    for (let k = s.days - 1; k >= 0; k--) {
      const day = istanbulDay(new Date(now - k * 86_400_000));
      out.push(by.get(day) ?? { day, visits: 0, views: 0 });
    }
    return out;
  }, [s.daily, s.days]);
  const max = Math.max(1, ...days.map((d) => d.visits));
  const best = days.reduce((a, d) => (d.visits > a.visits ? d : a), days[0]);
  const shown = hover !== null ? days[hover] : best;
  const step = s.days <= 7 ? 1 : s.days <= 30 ? 7 : 14;
  return (
    <section className="pn-card">
      <p className="pn-eyebrow">Günler</p>
      <h2>Günlük ziyaret</h2>
      <p className="an-readout" aria-live="polite">
        {hover === null && best.visits > 0 ? "En yoğun gün: " : ""}
        <strong>{dayLabel(shown.day, true)}</strong> · {n(shown.visits)} ziyaret · {n(shown.views)} içki sayfası
      </p>
      <div className="an-cols" style={{ ["--n" as string]: days.length }} onMouseLeave={() => setHover(null)}>
        <span className="an-axis-top" aria-hidden>
          {n(max)}
        </span>
        {days.map((d, k) => (
          <button
            key={d.day}
            className={`an-col${hover === k ? " on" : ""}`}
            onMouseEnter={() => setHover(k)}
            onFocus={() => setHover(k)}
            onBlur={() => setHover(null)}
            aria-label={`${dayLabel(d.day, true)}: ${d.visits} ziyaret`}
          >
            <span className="an-col-bar" style={{ height: d.visits ? `${Math.max(3, (d.visits / max) * 100)}%` : 0 }} />
          </button>
        ))}
      </div>
      <div className="an-cols-axis" style={{ ["--n" as string]: days.length }} aria-hidden>
        {days.map((d, k) => (
          <span key={d.day}>{(days.length - 1 - k) % step === 0 ? dayLabel(d.day) : ""}</span>
        ))}
      </div>
      <details className="an-table">
        <summary>Tablo olarak</summary>
        <table className="pn-table">
          <thead>
            <tr>
              <th>Gün</th>
              <th>Ziyaret</th>
              <th>İçki sayfası</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day}>
                <td>{dayLabel(d.day, true)}</td>
                <td>{n(d.visits)}</td>
                <td>{n(d.views)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

/** The week by hour (Istanbul time): when the menu is read. One hue, darker to brighter. */
function Heat({ s }: { s: VenueStats }) {
  const [hover, setHover] = useState<{ dow: number; hour: number } | null>(null);
  const grid = useMemo(() => {
    const g = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
    s.heat.forEach((h) => (g[h.dow - 1][h.hour] = h.visits));
    return g;
  }, [s.heat]);
  const max = Math.max(1, ...grid.flat());
  const busiest = useMemo(() => {
    let b = { dow: 1, hour: 0, v: 0 };
    grid.forEach((row, d) => row.forEach((v, h) => v > b.v && (b = { dow: d + 1, hour: h, v })));
    return b;
  }, [grid]);
  const level = (v: number) => (v ? Math.min(5, Math.ceil((v / max) * 5)) : 0);
  const at = hover ?? (busiest.v ? { dow: busiest.dow, hour: busiest.hour } : null);
  const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return (
    <section className="pn-card">
      <p className="pn-eyebrow">Saatler</p>
      <h2>Menünüz ne zaman okunuyor</h2>
      <p className="an-readout" aria-live="polite">
        {at ? (
          <>
            {!hover && "En yoğun saat: "}
            <strong>
              {DAY_LONG[at.dow - 1]} {hourLabel(at.hour)}–{hourLabel((at.hour + 1) % 24)}
            </strong>{" "}
            · {n(grid[at.dow - 1][at.hour])} ziyaret
          </>
        ) : (
          "Bu dönemde ziyaret yok."
        )}
      </p>
      <div className="an-heat" role="grid" aria-label="Günlere ve saatlere göre ziyaret" onMouseLeave={() => setHover(null)}>
        <span aria-hidden />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="an-heat-hour" aria-hidden>
            {h % 3 === 0 ? String(h).padStart(2, "0") : ""}
          </span>
        ))}
        {grid.map((row, d) => (
          <div key={d} role="row" className="an-heat-row">
            <span className="an-heat-day" role="rowheader">
              {DAYS[d]}
            </span>
            {row.map((v, h) => (
              <span
                key={h}
                role="gridcell"
                tabIndex={v ? 0 : -1}
                className={`an-cell l${level(v)}${hover && hover.dow === d + 1 && hover.hour === h ? " on" : ""}`}
                onMouseEnter={() => setHover({ dow: d + 1, hour: h })}
                onFocus={() => setHover({ dow: d + 1, hour: h })}
                aria-label={`${DAY_LONG[d]} ${hourLabel(h)}: ${v} ziyaret`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="an-heat-key" aria-hidden>
        <span>az</span>
        {[1, 2, 3, 4, 5].map((l) => (
          <span key={l} className={`an-cell l${l}`} />
        ))}
        <span>çok</span>
      </div>
    </section>
  );
}
