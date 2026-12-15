"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MenuItem } from "@/domain/types";
import { CATEGORY_LABEL, ingredientById } from "@/core/data/ingredients";
import { averagePour, defaultUnit, health, margin, marginRows, recipeCost, shelfUse, suggestPrice, unitHint, type CostSettings, type IngredientCost, type MarginRow } from "@/lib/cost";
import { loadCosts, saveCostSettings, saveIngredientCosts, saveItem, saveItemCost, type Costs, type Workspace } from "@/lib/panel/db";
import { kurusToTl, tl, tlToKurus } from "@/lib/panel/labels";
import type { IngredientCategory, Part } from "@/core/types";

/** undefined while loading, false when the database has no cost tables yet (0008 not applied) */
export function useCosts(venueId: string) {
  const [costs, setCosts] = useState<Costs | null | false>(null);
  const refresh = useCallback(
    () =>
      loadCosts(venueId).then(
        (c) => setCosts(c),
        () => setCosts(false),
      ),
    [venueId],
  );
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { costs, refresh };
}

const pct = (n: number, digits = 1) => `%${n.toLocaleString("tr-TR", { maximumFractionDigits: digits, minimumFractionDigits: digits })}`;
/** profit on a price without VAT has kuruş nobody needs: whole lira */
const tlRound = (k: number) => tl(Math.round(k / 100) * 100);
const nameOf = (id: string) => ingredientById(id)?.name.tr ?? id;
const VERSION_TAG: Record<MarginRow["version"], string> = { original: "", zero: "0%", alt: "" };
const HEALTH_LABEL = { good: "hedefte", watch: "hedefe yakın", high: "yüksek", unknown: "" } as const;

export function CostUnavailable() {
  return (
    <section className="pn-card">
      <p className="pn-eyebrow">Maliyet ve marj</p>
      <h2>Henüz hazır değil</h2>
      <p className="pn-hint">Maliyet tabloları bu veritabanında henüz kurulmadı. Kurulunca şişe fiyatlarınızı girip her içkinin maliyetini ve kârını burada göreceksiniz.</p>
    </section>
  );
}

// ───────────── Maliyet ve marj

export function MarginView({ ws, costs, refresh, reload, toShelf }: { ws: Workspace; costs: Costs; refresh: () => Promise<unknown>; reload: () => Promise<unknown>; toShelf: () => void }) {
  const s = costs.settings;
  const rows = useMemo(() => marginRows(ws.items, costs.ingredients, costs.items, s), [ws.items, costs, s]);
  const avg = averagePour(rows);
  const over = rows.filter((r) => r.suggestion !== null);
  const missing = rows.filter((r) => !r.complete);
  const sections = [...ws.sections].sort((a, b) => a.position - b.position);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const applyPrices = async (list: MarginRow[]) => {
    if (!list.length) return;
    const lines = list.map((r) => `${r.item.name.tr}${r.version === "zero" ? " (0%)" : r.version === "alt" ? ` (${r.item.details?.alt?.label.tr ?? "ikinci boy"})` : ""}: ${tl(r.price)} → ${tl(r.suggestion!)}`);
    const head = list.length === 1 ? "Bu fiyat değişecek:" : `${list.length} fiyat değişecek:`;
    if (!confirm(`${head}\n\n${lines.slice(0, 12).join("\n")}${lines.length > 12 ? `\n… ve ${lines.length - 12} fiyat daha` : ""}\n\nDeğişiklik fiyat geçmişine kaydedilir; basılı listeyi yeniden basmanız gerekir.`)) return;
    setBusy(true);
    setMsg("");
    try {
      // one save per line: a cocktail and its 0% version change together
      const by = new Map<string, MarginRow[]>();
      for (const r of list) by.set(r.item.id, [...(by.get(r.item.id) ?? []), r]);
      for (const [, rs] of by) {
        const it = rs[0].item;
        const patch: Partial<MenuItem> & { venueId: string } = { id: it.id, venueId: it.venueId };
        for (const r of rs) {
          if (r.version === "original") patch.price = r.suggestion!;
          else if (r.version === "zero") patch.zeroPrice = r.suggestion!;
          else if (it.details?.alt) patch.details = { ...it.details, alt: { ...it.details.alt, price: r.suggestion! } };
        }
        await saveItem(patch);
      }
      await reload();
      setMsg(`${list.length} fiyat güncellendi. Fiyat geçmişine kaydedildi.`);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pn-cost">
      <SettingsCard venueId={ws.venue.id} settings={s} saved={refresh} />

      <section className="pn-card pn-cost-summary" aria-label="Özet">
        <div className="pn-stat">
          <span>Ortalama maliyet oranı</span>
          <strong data-health={avg === null ? "unknown" : health(avg, s.target)}>{avg === null ? "—" : pct(avg)}</strong>
          <small>hedef {pct(s.target, 0)} · KDV hariç fiyat üzerinden</small>
        </div>
        <div className="pn-stat">
          <span>Hedefin üstünde</span>
          <strong data-health={over.length ? "high" : "good"}>{over.length}</strong>
          <small>{over.length ? "satır için fiyat önerisi var" : "satır yok"}</small>
        </div>
        <div className="pn-stat">
          <span>Maliyeti eksik</span>
          <strong data-health={missing.length ? "watch" : "good"}>{missing.length}</strong>
          {missing.some((r) => r.recipe) ? (
            <button className="pn-link" onClick={toShelf}>
              Şişe fiyatlarını girin
            </button>
          ) : (
            <small>{missing.length ? "porsiyon maliyetini aşağıda yazın" : "her satırın maliyeti belli"}</small>
          )}
        </div>
      </section>

      <section className="pn-card pn-margins">
        <div className="pn-margins-head">
          <div>
            <p className="pn-eyebrow">Satır satır</p>
            <h2>Maliyet ve kâr</h2>
          </div>
          {over.length > 0 && (
            <button className="btn" disabled={busy} onClick={() => applyPrices(over)}>
              {busy ? "Uygulanıyor…" : `Önerilen ${over.length} fiyatı uygula`}
            </button>
          )}
        </div>
        <p className="pn-hint">
          Kokteyllerin maliyeti tariften ve şişe fiyatlarından hesaplanır{s.extra ? `, her kokteyle ${tl(s.extra)} ek gider eklenir` : ""}. Şarap, bira ve yemekte porsiyon maliyetini siz yazarsınız. Oran, KDV hariç
          satış fiyatı üzerinden; öneri, hedef orana inen fiyatı 10 ₺&apos;ye yuvarlar.
        </p>
        {msg && <p className="pn-msg ok">{msg}</p>}
        <div className="pn-mrow pn-mrow-head" aria-hidden>
          <span>İçki</span>
          <span>Maliyet</span>
          <span>Fiyat</span>
          <span>Maliyet oranı</span>
          <span>Kâr</span>
          <span />
        </div>
        {sections.map((sec) => {
          const rs = rows.filter((r) => r.item.sectionId === sec.id).sort((a, b) => a.item.position - b.item.position);
          if (!rs.length) return null;
          return (
            <div key={sec.id} className="pn-mgroup">
              <h3>{sec.title.tr}</h3>
              {rs.map((r) => (
                <MarginLine key={`${r.key}-${r.price}-${r.cost}`} r={r} s={s} venueId={ws.venue.id} costs={costs} saved={refresh} busy={busy} apply={() => applyPrices([r])} />
              ))}
            </div>
          );
        })}
      </section>
    </div>
  );
}

function MarginLine({ r, s, venueId, costs, saved, busy, apply }: { r: MarginRow; s: CostSettings; venueId: string; costs: Costs; saved: () => Promise<unknown>; busy: boolean; apply: () => void }) {
  const h = r.complete ? health(r.pour, s.target) : "unknown";
  const scale = Math.max(50, s.target + 25);
  const tag = r.version === "alt" ? r.item.details?.alt?.label.tr : VERSION_TAG[r.version];
  return (
    <div className="pn-mrow" data-health={h} data-version={r.version}>
      <div className="pn-mname">
        <strong>{r.item.name.tr}</strong>
        {tag && <span className="pn-mtag">{tag}</span>}
        {!r.recipe && r.version === "original" && <small>porsiyon maliyeti</small>}
        {r.recipe && r.missing.length > 0 && (
          <small className="pn-mmissing">
            Fiyatı eksik: {r.missing.map(nameOf).join(", ")}
          </small>
        )}
      </div>
      <div className="pn-mcost">
        <span className="pn-mlabel">Maliyet</span>
        {r.recipe ? (
          r.cost === null ? (
            <span className="pn-muted">—</span>
          ) : (
            <span>
              {r.complete ? "" : "≥ "}
              {tl(r.cost)}
            </span>
          )
        ) : (
          <ServingCost r={r} venueId={venueId} costs={costs} saved={saved} />
        )}
      </div>
      <div className="pn-mprice">
        <span className="pn-mlabel">Fiyat</span>
        <span>{tl(r.price)}</span>
      </div>
      <div className="pn-mpour">
        <span className="pn-mlabel">Oran</span>
        {r.pour === null ? (
          <span className="pn-muted">—</span>
        ) : (
          <>
            <span className="pn-gauge" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.pour)} aria-label={`Maliyet oranı, hedef ${pct(s.target, 0)}`}>
              <span className="pn-gauge-fill" style={{ width: `${Math.min(100, (r.pour / scale) * 100)}%` }} />
              <span className="pn-gauge-target" style={{ left: `${(s.target / scale) * 100}%` }} />
            </span>
            <span className="pn-pour">
              {r.complete ? "" : "≥ "}
              {Number.isFinite(r.pour) ? pct(r.pour) : "—"}
              {r.complete && <small> {HEALTH_LABEL[h]}</small>}
            </span>
          </>
        )}
      </div>
      <div className="pn-mprofit">
        <span className="pn-mlabel">Kâr</span>
        {r.profit === null ? <span className="pn-muted">—</span> : <span>{r.complete ? tlRound(r.profit) : `≤ ${tlRound(r.profit)}`}</span>}
      </div>
      <div className="pn-msuggest">
        {r.suggestion !== null && (
          <button className="btn small ghost" disabled={busy} onClick={apply} title={`${pct(s.target, 0)} hedefi için`}>
            {tl(r.suggestion)} yap
          </button>
        )}
      </div>
    </div>
  );
}

/** the bar's own cost per serving for wine, beer, food (and the second size) */
function ServingCost({ r, venueId, costs, saved }: { r: MarginRow; venueId: string; costs: Costs; saved: () => Promise<unknown> }) {
  const c = costs.items.get(r.item.id);
  const start = kurusToTl(r.version === "alt" ? c?.altCost : c?.cost);
  const [v, setV] = useState(start);
  const [busy, setBusy] = useState(false);
  const k = v.trim() === "" ? undefined : tlToKurus(v);
  const valid = k === undefined || (Number.isFinite(k) && k >= 0);
  const changed = v !== start;
  return (
    <form
      className="pn-servecost"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!changed || !valid) return;
        setBusy(true);
        try {
          await saveItemCost(venueId, r.item.id, r.version === "alt" ? c?.cost : k, r.version === "alt" ? k : c?.altCost);
          await saved();
        } catch (err) {
          alert((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <input
        className="input"
        inputMode="decimal"
        value={v}
        placeholder="₺"
        onChange={(e) => setV(e.target.value)}
        aria-label={`${r.item.name.tr}${r.version === "alt" ? ` (${r.item.details?.alt?.label.tr ?? "ikinci boy"})` : ""} porsiyon maliyeti (₺)`}
        aria-invalid={!valid}
      />
      {changed && (
        <button className="btn small" disabled={!valid || busy}>
          Kaydet
        </button>
      )}
    </form>
  );
}

function SettingsCard({ venueId, settings, saved }: { venueId: string; settings: CostSettings; saved: () => Promise<unknown> }) {
  const init = useMemo(
    () => ({ vatAlcohol: String(settings.vatAlcohol).replace(".", ","), vatOther: String(settings.vatOther).replace(".", ","), target: String(settings.target).replace(".", ","), extra: kurusToTl(settings.extra) }),
    [settings],
  );
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => setF(init), [init]);
  const n = (x: string) => Number(x.replace(",", "."));
  const next: CostSettings = { vatAlcohol: n(f.vatAlcohol), vatOther: n(f.vatOther), target: n(f.target), extra: f.extra.trim() === "" ? 0 : tlToKurus(f.extra) };
  const valid =
    [next.vatAlcohol, next.vatOther].every((x) => Number.isFinite(x) && x >= 0 && x <= 50) && Number.isFinite(next.target) && next.target >= 5 && next.target <= 80 && Number.isFinite(next.extra) && next.extra >= 0;
  const changed = JSON.stringify(f) !== JSON.stringify(init);
  const field = (k: keyof typeof f, label: string, unit: string, hint?: string) => (
    <label className="pn-field">
      <span>{label}</span>
      <span className="pn-unitinput">
        {unit === "₺" && <em>₺</em>}
        <input className="input" inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        {unit === "%" && <em>%</em>}
      </span>
      {hint && <small>{hint}</small>}
    </label>
  );
  return (
    <section className="pn-card pn-cost-settings">
      <p className="pn-eyebrow">Hesap ayarları</p>
      <h2>Hedef ve KDV</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid || !changed) return;
          setBusy(true);
          setErr("");
          try {
            await saveCostSettings(venueId, next);
            await saved();
          } catch (x) {
            setErr((x as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="pn-cost-fields">
          {field("target", "Hedef maliyet oranı", "%", "Kokteyl barlarında çoğu zaman %18–24")}
          {field("vatAlcohol", "KDV · alkollü", "%")}
          {field("vatOther", "KDV · alkolsüz ve yemek", "%")}
          {field("extra", "Kokteyl başına ek gider", "₺", "Süs, buz, pipet…")}
        </div>
        <p className="pn-hint pn-small">Menü fiyatları KDV dahildir; oran KDV hariç fiyat üzerinden hesaplanır. KDV oranlarını mali müşavirinizle doğrulayın.</p>
        {err && <p className="pn-msg err">{err}</p>}
        {changed && (
          <div className="pn-row">
            <button className="btn" disabled={!valid || busy}>
              {busy ? "Kaydediliyor…" : "Ayarları kaydet"}
            </button>
            <button type="button" className="pn-link" onClick={() => setF(init)}>
              Vazgeç
            </button>
            {!valid && <span className="pn-bad pn-small">KDV 0–50, hedef 5–80 arasında olmalı.</span>}
          </div>
        )}
      </form>
    </section>
  );
}

// ───────────── Şişe fiyatları

const CATEGORY_ORDER: IngredientCategory[] = ["spirit", "liqueur", "wine", "bitters", "syrup", "citrus", "mixer", "other"];
interface Draft {
  ml: string;
  price: string;
  use: string;
}
const draftOf = (c: IngredientCost | undefined): Draft => ({ ml: c?.unitMl ? String(c.unitMl) : "", price: kurusToTl(c?.unitPrice), use: kurusToTl(c?.usePrice) });

export function ShelfView({ ws, costs, refresh, toMargins }: { ws: Workspace; costs: Costs; refresh: () => Promise<unknown>; toMargins: () => void }) {
  const shelf = useMemo(() => shelfUse(ws.items), [ws.items]);
  const names = useMemo(() => new Map(ws.items.map((i) => [i.id, i.name.tr])), [ws.items]);
  const isMissing = useCallback(
    (u: (typeof shelf)[number]) => {
      const c = costs.ingredients.get(u.id);
      return (u.byMl && (c?.unitPrice === undefined || !c.unitMl)) || (u.byUse && c?.usePrice === undefined);
    },
    [costs],
  );
  const missingCount = shelf.filter(isMissing).length;
  const [filter, setFilter] = useState<"missing" | "all">(missingCount ? "missing" : "all");
  // the rows shown stay put while the bar types: the filter reads the saved prices, and is fixed when the view opens or after saving
  const [shownIds, setShownIds] = useState<Set<string>>(() => new Set(shelf.filter((u) => filter === "all" || isMissing(u)).map((u) => u.id)));
  const [drafts, setDrafts] = useState<Map<string, Draft>>(new Map());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const pickFilter = (f: "missing" | "all") => {
    setFilter(f);
    setShownIds(new Set(shelf.filter((u) => f === "all" || isMissing(u)).map((u) => u.id)));
  };
  const draft = (id: string) => drafts.get(id) ?? draftOf(costs.ingredients.get(id));
  const edit = (id: string, patch: Partial<Draft>) => setDrafts((m) => new Map(m).set(id, { ...draft(id), ...patch }));
  const dirty = [...drafts.entries()].filter(([id, d]) => JSON.stringify(d) !== JSON.stringify(draftOf(costs.ingredients.get(id))));
  const parse = (id: string, d: Draft): IngredientCost | "bad" => {
    const price = d.price.trim() === "" ? undefined : tlToKurus(d.price);
    const use = d.use.trim() === "" ? undefined : tlToKurus(d.use);
    const ml = d.ml.trim() === "" ? undefined : Number(d.ml.replace(",", "."));
    if ([price, use].some((x) => x !== undefined && (!Number.isFinite(x) || x < 0))) return "bad";
    if (ml !== undefined && (!Number.isFinite(ml) || ml < 1 || ml > 20000)) return "bad";
    return { id, unitMl: price === undefined ? undefined : Math.round(ml ?? defaultUnit(id)), unitPrice: price, usePrice: use };
  };
  const parsed = dirty.map(([id, d]) => parse(id, d));
  const valid = parsed.every((p) => p !== "bad");

  const save = async () => {
    if (!valid || !dirty.length) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await saveIngredientCosts(ws.venue.id, parsed as IngredientCost[]);
      await refresh();
      setDrafts(new Map());
      setMsg(`${dirty.length} malzemenin fiyatı kaydedildi.`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  // after saving, a "missing" list drops the rows that are now priced
  useEffect(() => {
    if (filter === "missing" && !drafts.size) setShownIds(new Set(shelf.filter(isMissing).map((u) => u.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [costs]);

  const shown = shelf.filter((u) => shownIds.has(u.id));
  const groups = CATEGORY_ORDER.map((cat) => ({ cat, list: shown.filter((u) => (ingredientById(u.id)?.category ?? "other") === cat) })).filter((g) => g.list.length);

  return (
    <section className="pn-card pn-shelf">
      <p className="pn-eyebrow">Arka bar</p>
      <h2>Şişe fiyatları</h2>
      <p className="pn-hint">
        Menünüzdeki kokteyllerin kullandığı her malzeme burada (alkolsüz versiyonların yerine geçenler dahil). Şişenin hacmini ve <strong>KDV hariç alış fiyatını</strong> yazın; Garnish her tarifin
        maliyetini mililitre başına hesaplar. Bir avuç nane gibi ölçüsüz kullanılanlarda bir içkiye giden miktarın maliyetini yazın. Bu fiyatları yalnızca sahip ve yöneticiler görür.
      </p>
      {!shelf.length ? (
        <p className="pn-verify-empty">Menüde tarifli kokteyl yok. Kokteyl ekleyince malzemeleri burada listelenir.</p>
      ) : (
        <>
          <div className="pn-verify-bar">
            <div className="pn-seg" role="group" aria-label="Gösterilen malzemeler">
              <button className={filter === "missing" ? "on" : ""} aria-pressed={filter === "missing"} onClick={() => pickFilter("missing")}>
                Eksik ({missingCount})
              </button>
              <button className={filter === "all" ? "on" : ""} aria-pressed={filter === "all"} onClick={() => pickFilter("all")}>
                Tümü ({shelf.length})
              </button>
            </div>
            {missingCount === 0 && (
              <button className="pn-link" onClick={toMargins}>
                Her şeyin fiyatı var: marjlara bakın →
              </button>
            )}
          </div>
          {msg && <p className="pn-msg ok">{msg}</p>}
          {!shown.length && <p className="pn-verify-empty">Eksik fiyat kalmadı.</p>}
          {groups.map(({ cat, list }) => (
            <div key={cat} className="pn-shelf-group">
              <h3>{CATEGORY_LABEL[cat].tr}</h3>
              <ul className="pn-shelf-list">
                {list.map((u) => {
                  const d = draft(u.id);
                  const p = parse(u.id, d);
                  const perCl = p !== "bad" && p.unitPrice !== undefined && p.unitMl ? (p.unitPrice * 10) / p.unitMl : undefined;
                  const ing = ingredientById(u.id);
                  return (
                    <li key={u.id} className="pn-shelf-row" data-missing={isMissing(u) || undefined}>
                      <div className="pn-shelf-name">
                        <strong>{nameOf(u.id)}</strong>
                        {ing?.zero && <span className="pn-mtag">0%</span>}
                        <small title={u.drinks.map((i) => names.get(i)).join(", ")}>
                          {u.drinks.length} içkide · {u.drinks.slice(0, 3).map((i) => names.get(i)).join(", ")}
                          {u.drinks.length > 3 ? "…" : ""}
                        </small>
                      </div>
                      {u.byMl && (
                        <div className="pn-shelf-bottle">
                          <label className="pn-field">
                            <span>Şişe</span>
                            <span className="pn-unitinput">
                              <input className="input" inputMode="numeric" value={d.ml} placeholder={String(defaultUnit(u.id))} onChange={(e) => edit(u.id, { ml: e.target.value })} aria-label={`${nameOf(u.id)} şişe hacmi (ml)`} />
                              <em>ml</em>
                            </span>
                          </label>
                          <label className="pn-field">
                            <span>Alış fiyatı</span>
                            <span className="pn-unitinput">
                              <em>₺</em>
                              <input className="input" inputMode="decimal" value={d.price} onChange={(e) => edit(u.id, { price: e.target.value })} aria-label={`${nameOf(u.id)} alış fiyatı, KDV hariç (₺)`} />
                            </span>
                          </label>
                          <small className="pn-percl">{perCl !== undefined ? `1 cl ≈ ${tl(Math.round(perCl))}` : (unitHint(u.id) ?? "")}</small>
                        </div>
                      )}
                      {u.byUse && (
                        <div className="pn-shelf-use">
                          <label className="pn-field">
                            <span>Bir içkilik</span>
                            <span className="pn-unitinput">
                              <em>₺</em>
                              <input className="input" inputMode="decimal" value={d.use} onChange={(e) => edit(u.id, { use: e.target.value })} aria-label={`${nameOf(u.id)}, bir içkiye giden miktarın maliyeti (₺)`} />
                            </span>
                          </label>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {(dirty.length > 0 || err) && (
            <div className="pn-v-actions">
              <span>{valid ? `${dirty.length} malzeme değişti` : "Bir değer geçersiz: fiyat sayı, şişe 1–20.000 ml olmalı."}</span>
              {err && <span className="pn-bad">{err}</span>}
              <button className="pn-link" onClick={() => setDrafts(new Map())} disabled={busy}>
                Vazgeç
              </button>
              <button className="btn" onClick={save} disabled={!valid || busy || !dirty.length}>
                {busy ? "Kaydediliyor…" : "Fiyatları kaydet"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ───────────── the editor: what the recipe on screen costs, as it is typed

export function CostPeek({ parts, zeroParts, price, zeroPrice, alcoholFree, costs, shelfHref }: { parts: Part[]; zeroParts: Part[] | null; price: number; zeroPrice: number | null; alcoholFree: boolean; costs: Costs; shelfHref: string }) {
  const s = costs.settings;
  const line = (label: string, ps: Part[], p: number, vat: number) => {
    const c = recipeCost(ps, costs.ingredients, s.extra);
    const known = c.parts.some((x) => x.cost !== null);
    const m = known && p > 0 ? margin(p, c.cost, vat) : null;
    const h = c.complete && m ? health(m.pour, s.target) : "unknown";
    const sug = c.complete && m && m.pour > s.target ? suggestPrice(c.cost, s.target, vat) : null;
    return { label, c, known, m, h, sug };
  };
  const rows = [line("Orijinal", parts, price, alcoholFree ? s.vatOther : s.vatAlcohol), ...(zeroParts && zeroPrice !== null ? [line("Alkolsüz", zeroParts, zeroPrice, s.vatOther)] : [])];
  const missing = [...new Set(rows.flatMap((r) => r.c.missing))];
  return (
    <div className="pn-costpeek">
      <p className="pn-eyebrow">Maliyet · misafir görmez</p>
      {rows.map((r) => (
        <p key={r.label} className="pn-costpeek-line" data-health={r.h}>
          {rows.length > 1 && <span className="pn-mtag">{r.label}</span>}
          {r.known ? (
            <>
              <strong>
                {r.c.complete ? "" : "≥ "}
                {tl(r.c.cost)}
              </strong>
              {r.m && Number.isFinite(r.m.pour) && (
                <span>
                  {" "}
                  · oran {r.c.complete ? "" : "≥ "}
                  <b>{pct(r.m.pour)}</b> (hedef {pct(s.target, 0)})
                </span>
              )}
              {r.sug !== null && <span className="pn-costpeek-sug"> · önerilen {tl(r.sug)}</span>}
            </>
          ) : (
            <span className="pn-muted">Şişe fiyatı girilmemiş</span>
          )}
        </p>
      ))}
      {missing.length > 0 && (
        <p className="pn-costpeek-missing">
          Fiyatı eksik: {missing.map(nameOf).join(", ")} ·{" "}
          <a className="pn-link" href={shelfHref}>
            Şişe fiyatları
          </a>
        </p>
      )}
    </div>
  );
}
