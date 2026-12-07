"use client";

import { LANG } from "@/lib/i18n";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AllergenIcon } from "@/components/AllergenIcon";
import type { MenuItem } from "@/domain/types";
import { allergenById } from "@/lib/allergens";
import { shownOf, type PrintStatus } from "@/lib/compliance";
import { nameLang } from "@/lib/i18n";
import { checkLog, printRuns, team, verifyItems, type CheckRow, type PrintRun, type Workspace } from "@/lib/panel/db";
import { HistoryTab } from "./HistoryTab";
import { PAPER_LABEL, PrintStatusCard, when } from "./PrintStatus";

/**
 * Denetim: what an inspection asks for, in one place. The printed list at the door and what
 * changed since it was printed; every line's ingredients and allergens, confirmed by the bar
 * (who, when, what they saw); the record of prints and confirmations; the price history.
 */
export function ComplianceTab({ ws, reload, print }: { ws: Workspace; reload: () => Promise<unknown>; print: { status: PrintStatus | null | false; refresh: () => unknown } }) {
  const [log, setLog] = useState<CheckRow[] | null>(null);
  const [runs, setRuns] = useState<PrintRun[]>([]);
  const [who, setWho] = useState<Map<string, string>>(new Map());
  const id = ws.venue.id;
  const load = useCallback(async () => {
    // an older database without 0007 answers with an error: show empty records rather than spin
    const [l, r, t] = await Promise.all([checkLog(id).catch(() => []), printRuns(id).catch(() => []), team(id).catch(() => [])]);
    setLog(l);
    setRuns(r);
    setWho(new Map(t.map((m) => [m.userId, m.email])));
  }, [id]);
  useEffect(() => {
    load();
  }, [load, print.status]);

  return (
    <div className="pn-compliance">
      <PrintStatusCard ws={ws} status={print.status} refresh={print.refresh} />
      <VerifyCard
        ws={ws}
        log={log}
        who={who}
        after={async () => {
          await reload();
          await load();
        }}
      />
      <LogCard log={log} runs={runs} who={who} items={ws.items} />
      <HistoryTab ws={ws} />
    </div>
  );
}

function Allergens({ ids }: { ids: string[] }) {
  if (!ids.length) return <span className="pn-v-none">Bildirilmesi gereken alerjen yok</span>;
  return (
    <span className="pn-v-allergens">
      {ids.map((a) => (
        <span key={a} className="pn-v-allergen">
          <AllergenIcon id={a} size={16} /> {allergenById(a)?.name.tr ?? a}
        </span>
      ))}
    </span>
  );
}

function VerifyCard({ ws, log, who, after }: { ws: Workspace; log: CheckRow[] | null; who: Map<string, string>; after: () => Promise<unknown> }) {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const last = useMemo(() => {
    const m = new Map<string, CheckRow>();
    for (const r of log ?? []) if (!m.has(r.itemId)) m.set(r.itemId, r);
    return m;
  }, [log]);

  const items = ws.items;
  const done = items.filter((i) => i.checkedAt).length;
  const open = items.length - done;
  const sections = [...ws.sections].sort((a, b) => a.position - b.position);
  const shownItems = (sid: string) =>
    items
      .filter((i) => i.sectionId === sid && (filter === "all" || !i.checkedAt))
      .sort((a, b) => a.position - b.position);
  const visible = sections.flatMap((s) => shownItems(s.id));
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allPicked = visible.length > 0 && visible.every((i) => picked.has(i.id));

  const confirmPicked = async () => {
    const list = items.filter((i) => picked.has(i.id));
    if (!list.length) return;
    if (!confirm(`${list.length} satırın içindekilerini ve alerjenlerini tek tek kontrol ettiniz mi?\n\nDoğrulama sizin adınızla, tarihiyle kaydedilir ve misafir sayfasında görünür.`)) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const n = await verifyItems(ws.venue.id, list);
      setPicked(new Set());
      await after();
      setMsg(`${n} satır doğrulandı.`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const state = (it: MenuItem) => (it.checkedAt ? "ok" : last.has(it.id) ? "dropped" : "never");
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <section className="pn-card pn-verify">
      <p className="pn-eyebrow">İçerik ve alerjen</p>
      <h2>Doğrulama</h2>
      <p className="pn-hint">
        İçindekileri ve alerjenleri tariften Garnish çıkarır; son sözü siz söylersiniz. Her satırı kontrol edip doğrulayın: kimin, ne zaman, neyi doğruladığı değiştirilemez biçimde
        kaydedilir, misafir de içkinin sayfasında doğrulama tarihini görür. Tarifteki şişeler, süs, alkolsüz versiyon, açıklama ya da alerjenler değişirse doğrulama kendiliğinden düşer;
        fiyat, ad ya da sıra değişince düşmez.
      </p>
      <div className="pn-meter" role="meter" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} aria-label="Doğrulanan satırlar">
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="pn-meter-label">
        <strong>{done}</strong> / {items.length} satır doğrulandı{open > 0 ? ` · ${open} satır bekliyor` : ""}
      </p>

      <div className="pn-verify-bar">
        <div className="pn-seg" role="group" aria-label="Gösterilen satırlar">
          <button className={filter === "open" ? "on" : ""} aria-pressed={filter === "open"} onClick={() => setFilter("open")}>
            Bekleyen ({open})
          </button>
          <button className={filter === "all" ? "on" : ""} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            Tümü ({items.length})
          </button>
        </div>
        {visible.length > 0 && (
          <label className="pn-check">
            <input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(visible.map((i) => i.id)))} />
            Görünenlerin tümünü seç
          </label>
        )}
      </div>

      {msg && <p className="pn-msg ok">{msg}</p>}
      {err && <p className="pn-msg err">{err}</p>}

      {visible.length === 0 ? (
        <p className="pn-verify-empty">{items.length ? "Bütün satırlar doğrulandı." : "Menüde henüz satır yok."}</p>
      ) : (
        sections.map((s) => {
          const list = shownItems(s.id);
          if (!list.length) return null;
          return (
            <div key={s.id} className="pn-v-section">
              <h3>{s.title.tr}</h3>
              <ul className="pn-v-list">
                {list.map((it) => {
                  const sh = shownOf(it);
                  const st = state(it);
                  const c = last.get(it.id);
                  return (
                    <li key={it.id} className={`pn-v-row${picked.has(it.id) ? " picked" : ""}`} data-state={st}>
                      <input type="checkbox" className="pn-v-pick" checked={picked.has(it.id)} onChange={() => toggle(it.id)} aria-label={`${it.name.tr}: seç`} />
                      <div className="pn-v-body">
                        <p className="pn-v-head">
                          <strong lang={nameLang(it.name)}>{it.name.tr}</strong>
                          {!it.available && <span className="pn-pill">bitti</span>}
                          <span className="pn-v-state">
                            {st === "ok" ? `✓ ${when(it.checkedAt!)}${c?.by ? ` · ${who.get(c.by) ?? "eski bir ekip üyesi"}` : ""}` : st === "dropped" ? "Değişti, yeniden doğrulayın" : "Doğrulanmadı"}
                          </span>
                        </p>
                        {sh.inside && (
                          <p className="pn-v-inside">
                            {sh.inside}
                            {sh.garnish ? ` · süs: ${sh.garnish}` : ""}
                          </p>
                        )}
                        <Allergens ids={sh.allergens} />
                        {sh.zero && (
                          <div className="pn-v-zero">
                            <span className="pn-v-zero-tag">0%</span>
                            <p className="pn-v-inside">{sh.zero.inside}</p>
                            <Allergens ids={sh.zero.allergens} />
                          </div>
                        )}
                      </div>
                      <Link className="pn-link pn-v-edit" href={`/panel/${ws.venue.id}/icki/${it.id}`}>
                        Düzenle
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}

      {picked.size > 0 && (
        <div className="pn-v-actions">
          <span>{picked.size} satır seçili</span>
          <button className="pn-link" onClick={() => setPicked(new Set())}>
            Seçimi kaldır
          </button>
          <button className="btn" disabled={busy} onClick={confirmPicked}>
            {busy ? "Kaydediliyor…" : "Kontrol ettim, doğrula"}
          </button>
        </div>
      )}
    </section>
  );
}

/** Prints and confirmations, newest first: the record an inspection can ask for. */
function LogCard({ log, runs, who, items }: { log: CheckRow[] | null; runs: PrintRun[]; who: Map<string, string>; items: MenuItem[] }) {
  const [all, setAll] = useState(false);
  if (!log) return null;
  const person = (id: string | null) => (id ? (who.get(id) ?? "eski bir ekip üyesi") : "eski bir ekip üyesi");
  // one confirmation of several lines is one entry
  const groups = new Map<string, CheckRow[]>();
  for (const r of log) {
    const k = `${r.at}|${r.by}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const nameOf = (r: CheckRow) => items.find((i) => i.id === r.itemId)?.name.tr ?? r.shown?.name ?? "(silinmiş satır)";
  const entries = [
    ...[...groups.values()].map((rows) => {
      const names = rows.map(nameOf);
      return {
        key: `c${rows[0].id}`,
        at: rows[0].at,
        kind: "Doğrulama",
        by: person(rows[0].by),
        text: names.length <= 3 ? names.join(", ") : `${names.slice(0, 2).join(", ")} ve ${names.length - 2} satır daha`,
      };
    }),
    ...runs.map((r) => ({ key: `p${r.id}`, at: r.at, kind: "Basım", by: person(r.by), text: `${LANG[r.lang]?.tr ?? r.lang} · ${PAPER_LABEL[r.paper]}` })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  if (!entries.length) return null;
  const shown = all ? entries : entries.slice(0, 12);
  return (
    <section className="pn-card">
      <p className="pn-eyebrow">Kayıt</p>
      <h2>Basımlar ve doğrulamalar</h2>
      <p className="pn-hint">Değiştirilemez ve silinemez. Denetimde, listenin ne zaman basıldığını ve bilgileri kimin doğruladığını göstermek için.</p>
      <div className="pn-tablewrap">
        <table className="pn-table pn-log">
          <thead>
            <tr>
              <th>Tarih</th>
              <th>Kayıt</th>
              <th>Kim</th>
              <th>Ayrıntı</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e.key}>
                <td>{when(e.at)}</td>
                <td>{e.kind}</td>
                <td>{e.by}</td>
                <td className="pn-log-text">{e.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {entries.length > shown.length && (
        <button className="pn-link" onClick={() => setAll(true)}>
          Tümünü göster ({entries.length})
        </button>
      )}
    </section>
  );
}
