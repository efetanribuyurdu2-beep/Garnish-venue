"use client";

import { LANG } from "@/lib/i18n";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CHANGE_LABEL, CHANGE_ORDER, isStale, staleSummary, type PrintChange, type PrintStatus } from "@/lib/compliance";
import { printStatus, recordPrint, type Workspace } from "@/lib/panel/db";
import { tl } from "@/lib/panel/labels";

export const when = (s: string) => new Date(s).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
export const PAPER_LABEL = { world: "dünyanın renkleri", light: "açık kâğıt", elsewhere: "panelden işaretlendi" } as const;

/**
 * The printed list's state: the last print and what changed since (0007_compliance.sql).
 * Asked again whenever the workspace reloads and when the panel comes back into view
 * (the list is printed in another tab).
 */
export function usePrintStatus(ws: Workspace) {
  // null while asking; false when the database cannot tell (an older one without 0007): the cards stay away
  const [status, setStatus] = useState<PrintStatus | null | false>(null);
  const id = ws.venue.id;
  const refresh = useCallback(() => printStatus(id).then(setStatus, () => setStatus(false)), [id]);
  useEffect(() => {
    refresh();
  }, [refresh, ws]);
  useEffect(() => {
    const again = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", again);
    window.addEventListener("focus", again);
    return () => {
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("focus", again);
    };
  }, [refresh]);
  return { status, refresh };
}

type State = "never" | "stale" | "current";
const stateOf = (s: PrintStatus): State => (!s.last ? "never" : isStale(s) ? "stale" : "current");

/** On every tab of a published bar while the list at the door is missing or out of date. */
export function PrintBanner({ ws, status, canEdit }: { ws: Workspace; status: PrintStatus | null | false; canEdit: boolean }) {
  if (!status || !ws.venue.published) return null;
  const state = stateOf(status);
  if (state === "current") return null;
  return (
    <div className="pn-banner" role="status" data-state={state}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="pn-banner-icon">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 8V3h10v5M6 18H4v-8h16v8h-2M7 14h10v7H7z" />
        </g>
      </svg>
      <p>
        <strong>{state === "never" ? "Basılı fiyat listeniz henüz basılmadı." : "Basılı fiyat listeniz eskidi."}</strong>{" "}
        {state === "never" ? "QR menünün yanında basılı bir liste bulunması zorunlu." : `Son basımdan bu yana ${staleSummary(status)}.`}
      </p>
      <div className="pn-row">
        <a className="btn small" href={`/yazdir/${ws.venue.slug}`} target="_blank" rel="noreferrer">
          {state === "never" ? "Listeyi bas ↗" : "Yeni listeyi bas ↗"}
        </a>
        {canEdit && state === "stale" && (
          <Link className="pn-link" href={`/panel/${ws.venue.id}?t=denetim`}>
            Neler değişti?
          </Link>
        )}
      </div>
    </div>
  );
}

function changeLine(c: PrintChange) {
  const name = c.name?.tr ?? "(silinmiş satır)";
  const money = (k: number | null) => (k === null ? "—" : tl(k));
  switch (c.kind) {
    case "new":
      return [name, c.to === null ? "" : tl(c.to)];
    case "price":
      return [name, `${money(c.from)} → ${money(c.to)}`];
    case "zero":
      return [`${name} · alkolsüz`, c.from === null ? `eklendi, ${money(c.to)}` : c.to === null ? "kaldırıldı" : `${money(c.from)} → ${money(c.to)}`];
    case "gone":
      return [name, c.from === null ? "" : tl(c.from)];
    default:
      return [name, ""];
  }
}

/** The list at the door: printed when, by whom, and what changed since, with the way to print it again. */
export function PrintStatusCard({ ws, status, refresh }: { ws: Workspace; status: PrintStatus | null | false; refresh: () => unknown }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (status === false) return null;
  if (!status) return <section className="pn-card pn-printstate" aria-busy="true" />;
  const state = stateOf(status);
  const last = status.last;
  const live = ws.venue.published;
  const order = (c: PrintChange) => ws.items.find((i) => i.id === c.item)?.position ?? 999;
  const groups = CHANGE_ORDER.map((k) => [k, status.changes.filter((c) => c.kind === k).sort((a, b) => order(a) - order(b))] as const).filter(([, list]) => list.length);

  const elsewhere = async () => {
    if (!confirm("Menünün şu anki hâlini basıp kapıya ve masalara koyduğunuzu kaydedelim mi? Uyarı kalkar; kayıt sizin adınızla tutulur.")) return;
    setBusy(true);
    setErr("");
    try {
      await recordPrint(ws.venue.id, "tr", "elsewhere");
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pn-card pn-printstate" data-state={state}>
      <p className="pn-eyebrow">Kapıdaki fiyat listesi</p>
      <h2>
        {state === "never" ? "Henüz basılmadı" : state === "stale" ? "Basılı liste eskidi" : "Basılı liste güncel"}
        <span className="pn-state-dot" aria-hidden />
      </h2>
      <p className="pn-hint">
        {state === "never"
          ? live
            ? "QR menünün yanında basılı bir fiyat listesi bulunması zorunlu. Listeyi basın; panel ne zaman basıldığını ve sonra neyin değiştiğini takip etsin."
            : "Menü yayına girmeden önce de basabilirsiniz. Panel ne zaman basıldığını ve sonra neyin değiştiğini takip eder."
          : state === "stale"
            ? `Son basımdan bu yana ${staleSummary(status)}. Kapıdaki ve masalardaki listeyi yenileyin: listede olmayan bir fiyat istenemez.`
            : "Son basımdan bu yana menüde listeyi etkileyen bir değişiklik olmadı."}
      </p>
      {last && (
        <p className="pn-printstate-last">
          Son basım <strong>{when(last.at)}</strong> · {last.by ?? "eski bir ekip üyesi"} · {LANG[last.lang]?.tr ?? last.lang} · {PAPER_LABEL[last.paper]}
        </p>
      )}
      {groups.length > 0 && (
        <details className="pn-changes" open={state === "stale"}>
          <summary>Neler değişti ({status.changes.length})</summary>
          {groups.map(([k, list]) => (
            <div key={k} className="pn-change-group" data-kind={k}>
              <p className="pn-change-head">
                {CHANGE_LABEL[k]} <span>{list.length}</span>
              </p>
              <ul>
                {list.map((c) => {
                  const [name, detail] = changeLine(c);
                  return (
                    <li key={`${c.kind}-${c.item}`}>
                      <span>{name}</span>
                      {detail && <span className="pn-change-detail">{detail}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {groups.some(([k]) => k === "gone") && <p className="pn-hint pn-small">Listede olup menüde olmayan satırlar listeyi geçersiz kılmaz; misafire &quot;bitti&quot; denir.</p>}
        </details>
      )}
      {err && <p className="pn-msg err">{err}</p>}
      <div className="pn-row">
        {live ? (
          <a className="btn" href={`/yazdir/${ws.venue.slug}`} target="_blank" rel="noreferrer">
            {state === "never" ? "Listeyi bas ↗" : state === "stale" ? "Yeni listeyi bas ↗" : "Listeyi aç ↗"}
          </a>
        ) : (
          <Link className="btn" href={`/panel/${ws.venue.id}/onizleme`}>
            Önizlemede gör
          </Link>
        )}
        {state !== "current" && (
          <button className="pn-link" disabled={busy} onClick={elsewhere}>
            Başka yerden bastım, işaretle
          </button>
        )}
      </div>
      <p className="pn-hint pn-small">Basım, listedeki &quot;Yazdır · PDF kaydet&quot; düğmesine panele girişliyken bastığınız an kaydedilir.</p>
    </section>
  );
}
