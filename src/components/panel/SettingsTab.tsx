"use client";

import Link from "next/link";
import { useState } from "react";
import { PALETTES, WORLDS } from "@/core/data/worlds";
import { saveVenue, type PanelVenue, type Workspace } from "@/lib/panel/db";
import { WORLD_LINE } from "@/lib/panel/labels";
import { LANG, LANGS } from "@/lib/i18n";
import { TranslateBar, useTranslate, type TField } from "@/components/panel/Translate";
import type { L, MenuLang } from "@/core/types";

const blank = (l?: L): L => Object.fromEntries(LANGS.map((x) => [x, l?.[x] ?? ""])) as L;
/** what is saved: Turkish, English (else the Turkish), and each other language the bar writes */
const clean = (l: L, langs: MenuLang[]): L => {
  const out: L = { tr: l.tr.trim(), en: (l.en || l.tr).trim() };
  for (const x of langs) if (x !== "tr" && x !== "en" && l[x]?.trim()) out[x] = l[x]!.trim();
  return out;
};
const orNone = (l: L, langs: MenuLang[]) => (LANGS.some((x) => l[x]?.trim()) ? clean(l, langs) : undefined);
const SERVICE: L = {
  tr: "Fiyatlara KDV dahildir. Servis ücreti alınmaz.",
  en: "Prices include VAT. No service charge.",
  ru: "Цены включают НДС. Плата за обслуживание не взимается.",
  de: "Preise inklusive MwSt. Keine Servicegebühr.",
  ar: "الأسعار شاملة ضريبة القيمة المضافة. لا تُضاف رسوم خدمة.",
  fr: "Prix TTC. Service non facturé.",
  es: "Precios con IVA incluido. Sin cargo por servicio.",
};

/** The bar's identity on the menu: name, line, world, languages, house notes, publishing. */
export function SettingsTab({ ws, reload }: { ws: Workspace; reload: () => Promise<unknown> }) {
  const v = ws.venue;
  const [f, setF] = useState({
    name: v.name,
    city: v.city,
    tagline: blank(v.tagline),
    world: v.world,
    palette: v.palette ?? "noir",
    languages: v.languages,
    footer: blank(v.footer),
    serviceNote: blank(v.serviceNote ? { ...SERVICE, ...v.serviceNote } : SERVICE),
    instagram: v.instagram ?? "",
    published: v.published,
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const hasItems = ws.items.some((i) => i.available);
  const tr = useTranslate(v.id);
  const set = <K extends keyof typeof f>(k: K, val: (typeof f)[K]) => setF((x) => ({ ...x, [k]: val }));
  const pair = (k: "tagline" | "footer" | "serviceNote", label: string, hint?: string) => (
    <div className="pn-field">
      <span>{label}</span>
      <div className="pn-pair">
        {LANGS.filter((x) => x === "tr" || f.languages.includes(x)).map((x) => (
          <input
            key={x}
            className={`input${tr.mark(k, x) ? " pn-drafted" : ""}`}
            lang={x}
            dir={LANG[x].dir}
            value={f[k][x] ?? ""}
            onChange={(e) => {
              tr.unmark(k, x);
              set(k, { ...f[k], [x]: e.target.value });
            }}
            placeholder={LANG[x].native}
            aria-label={`${label} (${LANG[x].code})`}
          />
        ))}
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.published && !hasItems) return setMsg({ kind: "err", text: "Yayına almadan önce menüye en az bir içki ekleyin." });
    setBusy(true);
    setMsg(null);
    try {
      const patch: Partial<PanelVenue> = {
        name: f.name.trim(),
        city: f.city.trim(),
        tagline: clean(f.tagline, f.languages),
        world: f.world,
        palette: f.world === "maison" ? f.palette : undefined,
        languages: f.languages,
        footer: orNone(f.footer, f.languages),
        serviceNote: orNone(f.serviceNote, f.languages),
        instagram: f.instagram.replace(/^@/, "").trim() || undefined,
        published: f.published,
      };
      await saveVenue(v.id, patch);
      await reload();
      setMsg({ kind: "ok", text: f.published ? "Kaydedildi. Menünüz yayında." : "Kaydedildi." });
    } catch (err) {
      setMsg({ kind: "err", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="pn-card pn-form pn-settings" onSubmit={save}>
      <p className="pn-eyebrow">Ayarlar</p>
      <h2>Menünüzün kimliği</h2>
      <div className="pn-grid2">
        <label className="pn-field">
          <span>Barın adı</span>
          <input className="input" required value={f.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label className="pn-field">
          <span>Şehir</span>
          <input className="input" value={f.city} onChange={(e) => set("city", e.target.value)} />
        </label>
      </div>
      <fieldset className="pn-field">
        <span>Menünün dilleri</span>
        <div className="pn-row pn-langs">
          {LANGS.map((x) => {
            const on = f.languages.includes(x);
            return (
              <button
                type="button"
                key={x}
                className={`chip${on ? " on" : ""}`}
                aria-pressed={on}
                disabled={x === "tr"}
                onClick={() => set("languages", on ? f.languages.filter((y) => y !== x) : LANGS.filter((y) => y === x || f.languages.includes(y)))}
              >
                {LANG[x].tr} <small lang={x}>{LANG[x].native}</small>
              </button>
            );
          })}
        </div>
        <small>
          Türkçe her zaman açık. Seçtiğiniz diller misafirin dil düğmesinde çıkar. Bir satırı o dile çevirmediyseniz misafir İngilizcesini, o da yoksa Türkçesini görür.
        </small>
      </fieldset>
      <TranslateBar
        tr={tr}
        langs={f.languages}
        fields={[
          { id: "tagline", label: "Alt başlık", kind: "section", value: f.tagline, set: (l) => setF((x) => ({ ...x, tagline: l })) },
          { id: "footer", label: "Kapanış cümlesi", kind: "story", value: f.footer, set: (l) => setF((x) => ({ ...x, footer: l })) },
          { id: "serviceNote", label: "Yasal not", kind: "note", value: f.serviceNote, set: (l) => setF((x) => ({ ...x, serviceNote: l })) },
        ] satisfies TField[]}
        hint="Alt başlık, kapanış cümlesi ve yasal notun boş dillerini yapay zekâ taslak olarak yazar; kaydetmeden önce okuyun."
      />
      {pair("tagline", "Alt başlık", "Menünün en üstünde, adın üstünde durur. Ör. Kokteyl Salonu · Karaköy")}

      <fieldset className="pn-field">
        <span>Dünya</span>
        <div className="pn-worlds big">
          {WORLDS.map((w) => (
            <button type="button" key={w.id} className={`pn-world wc-${w.id}${f.world === w.id ? " on" : ""}`} aria-pressed={f.world === w.id} onClick={() => set("world", w.id)}>
              <span className="lp-world-emblem" aria-hidden />
              <span lang={w.name.tr === w.name.en ? "en" : undefined}>{w.name.tr}</span>
              <small>{WORLD_LINE[w.id]}</small>
            </button>
          ))}
        </div>
      </fieldset>
      {f.world === "maison" && (
        <fieldset className="pn-field">
          <span>Maison paleti</span>
          <div className="pn-row">
            {PALETTES.map((p) => (
              <button type="button" key={p.id} className={`chip${f.palette === p.id ? " on" : ""}`} onClick={() => set("palette", p.id)}>
                <span className="pn-swatch" style={{ background: `linear-gradient(135deg, ${p.swatch[0]} 50%, ${p.swatch[1]} 50%)` }} aria-hidden /> {p.name.tr}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {pair("footer", "Kapanış cümlesi", "Menünün sonunda, barın sesiyle. Ör. Her kokteyl siparişle hazırlanır.")}
      {pair("serviceNote", "Yasal not", "Her sayfanın altında görünür. KDV ve servis ücreti bilgisi.")}
      <label className="pn-field">
        <span>Instagram</span>
        <input className="input" value={f.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@kullaniciadi" />
      </label>

      <label className={`pn-publish${f.published ? " on" : ""}`}>
        <input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} />
        <span>
          <strong>{f.published ? "Yayında" : "Taslak"}</strong>
          <small>{f.published ? "Misafirler QR kodla menünüzü açabilir." : "Misafirler göremez. Önizleme bağlantısını bilenler görebilir."}</small>
        </span>
      </label>

      {!v.published && (
        <p className="pn-hint">
          Yayına almadan önce <Link href={`/panel/${v.id}/onizleme`}>önizlemede</Link> misafirin göreceği menüye ve basılı listeye bakın.
        </p>
      )}

      <div className="pn-actions pn-actions-tabbed">
        <button className="btn" disabled={busy}>
          {busy ? "Kaydediliyor…" : "Kaydet"}
        </button>
        {msg && <p className={`pn-msg ${msg.kind}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
