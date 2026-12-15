"use client";

import { useEffect, useState } from "react";
import { LANG, LANGS } from "@/lib/i18n";
import { translateConfigured, translateTexts } from "@/lib/panel/db";
import { missing, type Ask, type Target, type TextKind } from "@/lib/translate";
import type { L, MenuLang } from "@/core/types";

/** one of the bar's texts the panel can draft in other languages */
export interface TField {
  id: string;
  label: string;
  kind: TextKind;
  value: L;
  set: (l: L) => void;
  multiline?: boolean;
  /** the Turkish and English as loaded: when they change, the translations may be out of date */
  base?: L;
}

let known: Promise<boolean> | undefined;
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} ve ${xs[xs.length - 1]}` : xs[0]);

/**
 * "Çevir": asks the server for drafts and puts them in the fields, marked, for
 * the bar to read before it saves. `mark(id, lang)` says where a field's words
 * came from until the bar types in it.
 */
export function useTranslate(venueId: string) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [marks, setMarks] = useState<Record<string, "ai" | "library">>({});
  useEffect(() => {
    (known ??= translateConfigured()).then(setConfigured);
  }, []);

  /** `all`: draft every language again, not only the empty ones */
  const run = async (fields: TField[], langs: MenuLang[], all = false) => {
    const extras = langs.filter((x) => x !== "tr" && x !== "en") as Target[];
    const asks: Ask[] = fields
      .map((f) => {
        const empty = missing(f.value, langs, f.kind);
        const wanted = all ? [...new Set<Target>([...empty.filter((x) => x === "en"), ...(marks[`${f.id}/en`] ? (["en"] as Target[]) : []), ...extras])] : empty;
        return { id: f.id, kind: f.kind, tr: f.value.tr, en: f.value.en, langs: wanted };
      })
      .filter((a) => a.langs.length && (a.tr.trim() || a.en.trim()));
    if (!asks.length) return setMsg({ kind: "ok", text: "Çevrilecek boş alan yok." });
    setBusy(true);
    setMsg(null);
    try {
      const drafts = await translateTexts(venueId, asks);
      const byField = new Map<string, typeof drafts>();
      for (const d of drafts) byField.set(d.id, [...(byField.get(d.id) ?? []), d]);
      for (const f of fields) {
        const got = byField.get(f.id);
        if (got?.length) f.set({ ...f.value, ...Object.fromEntries(got.map((d) => [d.lang, d.text])) });
      }
      setMarks((m) => ({ ...m, ...Object.fromEntries(drafts.map((d) => [`${d.id}/${d.lang}`, d.source])) }));
      const lib = drafts.filter((d) => d.source === "library").length;
      setMsg({
        kind: "ok",
        text: `${drafts.length} çeviri taslağı eklendi${lib ? ` (${lib} tanesi Garnish kütüphanesinden)` : ""}. Kaydetmeden önce okuyun; isterseniz değiştirin.`,
      });
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const mark = (id: string, lang: MenuLang) => marks[`${id}/${lang}`];
  const unmark = (id: string, lang: MenuLang) =>
    setMarks((m) => {
      if (!m[`${id}/${lang}`]) return m;
      const { [`${id}/${lang}`]: _, ...rest } = m;
      return rest;
    });
  return { configured, busy, msg, run, mark, unmark };
}
export type Translator = ReturnType<typeof useTranslate>;

/** the small tag beside a field filled by "Çevir" */
export function DraftTag({ source }: { source?: "ai" | "library" }) {
  if (!source) return null;
  return (
    <em className="pn-drafttag" data-source={source}>
      {source === "library" ? "Garnish kütüphanesinden" : "Taslak · okuyun"}
    </em>
  );
}

/** the buttons and the message, for any form that has texts in several languages */
export function TranslateBar({ tr, fields, langs, hint }: { tr: Translator; fields: TField[]; langs: MenuLang[]; hint?: string }) {
  if (!tr.configured) return null;
  const extras = langs.some((x) => x !== "tr" && x !== "en");
  const anyDone = fields.some((f) => LANGS.some((x) => x !== "tr" && x !== "en" && langs.includes(x) && f.value[x]?.trim()));
  return (
    <div className="pn-translate">
      <div className="pn-row">
        <button type="button" className="btn ghost small" disabled={tr.busy} onClick={() => tr.run(fields, langs)} aria-busy={tr.busy}>
          {tr.busy ? "Çevriliyor…" : "Boşları çevir"}
        </button>
        {extras && anyDone && (
          <button
            type="button"
            className="pn-link"
            disabled={tr.busy}
            onClick={() => confirm("Diğer dillerde yazılı olanların yerine yeni taslaklar gelsin mi?") && tr.run(fields, langs, true)}
          >
            Hepsini yeniden çevir
          </button>
        )}
      </div>
      <small>{hint ?? "Yapay zekâ taslak yazar; misafir görmeden önce siz okursunuz. Boş bıraktığınız dilde İngilizcesi görünür."}</small>
      {tr.msg && (
        <p className={`pn-msg ${tr.msg.kind}`} role="status">
          {tr.msg.text}
        </p>
      )}
    </div>
  );
}

/**
 * "Diğer diller": the bar's other menu languages, one block each, with a field
 * per text. Empty means the guest sees the English.
 */
export function OtherLanguages({ tr, fields, langs, venueId }: { tr: Translator; fields: TField[]; langs: MenuLang[]; venueId: string }) {
  const extras = LANGS.filter((x) => x !== "tr" && x !== "en" && langs.includes(x));
  // the bar's own Turkish or English changed (an English "Çevir" just drafted does not count)
  const stale = fields.filter((f) => f.base && (f.base.tr !== f.value.tr || (f.base.en !== f.value.en && !tr.mark(f.id, "en"))) && extras.some((x) => f.value[x]?.trim()));
  if (!extras.length && !tr.configured) return null;
  return (
    <section className="pn-card pn-otherlangs">
      <p className="pn-eyebrow">Diğer diller</p>
      {extras.length ? (
        <p className="pn-hint">
          Menünüz {list(extras.map((x) => LANG[x].tr))} da açılıyor. Boş bıraktığınız alanda misafir İngilizcesini görür.
        </p>
      ) : (
        <p className="pn-hint">
          Menünüz Türkçe ve İngilizce. Boş İngilizce alanları çevirebilirsiniz; başka diller için <a href={`/panel/${venueId}?t=ayar`}>Ayarlar → Menünün dilleri</a>.
        </p>
      )}
      <TranslateBar tr={tr} fields={fields} langs={langs} />
      {stale.length > 0 && (
        <p className="pn-msg err pn-stale" role="status">
          {stale.map((f) => f.label).join(", ")}: Türkçesi ya da İngilizcesi değişti, diğer dillerdeki metni kontrol edin.{" "}
          {tr.configured && (
            <button type="button" className="pn-link" disabled={tr.busy} onClick={() => tr.run(stale, langs, true)}>
              Bunları yeniden çevir
            </button>
          )}
        </p>
      )}
      {extras.map((x) => (
        <fieldset key={x} className="pn-langblock" lang={x} dir={LANG[x].dir}>
          <legend>
            <span lang={x}>{LANG[x].native}</span> <small lang="tr">{LANG[x].tr}</small>
          </legend>
          {fields.map((f) => {
            const props = {
              className: `input${tr.mark(f.id, x) ? " pn-drafted" : ""}`,
              value: f.value[x] ?? "",
              placeholder: f.value.en || f.value.tr,
              "aria-label": `${f.label} (${LANG[x].code})`,
              onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                tr.unmark(f.id, x);
                f.set({ ...f.value, [x]: e.target.value });
              },
            };
            return (
              <label key={f.id} className="pn-field">
                <span lang="tr" dir="ltr">
                  {f.label} <DraftTag source={tr.mark(f.id, x)} />
                </span>
                {f.multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
              </label>
            );
          })}
        </fieldset>
      ))}
    </section>
  );
}
