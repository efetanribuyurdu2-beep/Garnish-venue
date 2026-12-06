"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadWorkspace, menuUrls, previewLink, saveVenue, type PreviewLink, type Workspace } from "@/lib/panel/db";

/** the printed list is laid out for A4 above 820 px wide: the frame is that wide, then scaled to the pane */
const PAPER_W = 880;
const daysLeft = (s: string) => Math.max(0, Math.ceil((new Date(s).getTime() - Date.now()) / 86_400_000));

/**
 * The bar's menu as guests will see it, before and after it is published: the
 * guest menu in a phone and the printed price list, side by side (one at a time
 * on a phone). A draft opens through a private link, which can also go to
 * someone without an account; "Yayına al" publishes from here.
 */
export default function PreviewPage() {
  const { venue: id } = useParams<{ venue: string }>();
  const [ws, setWs] = useState<Workspace | null | undefined>(undefined);
  const [link, setLink] = useState<PreviewLink | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"phone" | "paper">("phone");
  const [stamp, setStamp] = useState(0);
  const [copied, setCopied] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);

  const load = useCallback(async () => {
    const w = await loadWorkspace(id);
    setWs(w);
    if (w && !w.venue.published && w.role !== "staff") setLink(await previewLink(id));
  }, [id]);
  useEffect(() => {
    load().catch((e) => setErr((e as Error).message));
  }, [load]);

  // the A4 sheet keeps its layout and shrinks to the pane
  useEffect(() => {
    const el = paper.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / PAPER_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ws, view, link]);

  if (ws === undefined && !err) return <div className="pn-loading" aria-busy="true" />;
  if (!ws)
    return (
      <div className="pn-empty">
        <h1>{err ? "Önizleme açılamadı" : "Bu bara erişiminiz yok"}</h1>
        {err && <p>{err}</p>}
        <Link className="btn ghost" href="/panel">
          Barlarım
        </Link>
      </div>
    );

  const v = ws.venue;
  const live = v.published;
  if (ws.role === "staff")
    return (
      <div className="pn-empty">
        <h1>Önizleme sahip ve yöneticiler için</h1>
        <Link className="btn ghost" href={`/panel/${id}`}>
          {v.name}
        </Link>
      </div>
    );

  const urls = menuUrls(v.slug, live ? undefined : link?.token);
  const ready = live || Boolean(link);
  const shared = link ? `${location.origin}${urls.menu}` : "";
  const hasItems = ws.items.some((i) => i.available);
  const embedded = urls.print + (urls.print.includes("?") ? "&" : "?") + "gomulu=1";

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await fn();
      setMsg(done);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const publish = () =>
    act(async () => {
      await saveVenue(v.id, { published: true });
      setWs(await loadWorkspace(id));
      setStamp((n) => n + 1);
    }, "Menünüz yayında. Misafirler QR kodla açabilir.");
  const renew = () =>
    act(async () => {
      setLink(await previewLink(id, true));
      setStamp((n) => n + 1);
    }, "Yeni bağlantı hazır. Eskisi artık açılmıyor.");

  return (
    <div className="pn-page pn-preview-page" data-world-hint={v.world}>
      <header className="pn-head">
        <Link href={`/panel/${id}`} className="pn-back">
          ← {v.name}
        </Link>
        <div className="pn-head-row">
          <div>
            <p className="pn-eyebrow">Önizleme</p>
            <h1>Misafirin göreceği menü</h1>
            <p className="pn-head-meta">
              <span className={`pn-pill ${live ? "live" : ""}`}>{live ? "Yayında" : "Taslak"}</span>{" "}
              {live ? "Misafirler bu menüyü görüyor." : "Misafirler henüz göremiyor."}
            </p>
          </div>
          <div className="pn-row pn-open">
            <button className="btn ghost small" onClick={() => setStamp((n) => n + 1)} title="Panelde yaptığınız son değişikliklerle yeniden yükler">
              ↻ Yenile
            </button>
            {!live && (
              <button className="btn" disabled={busy || !hasItems} onClick={publish} title={hasItems ? undefined : "Önce menüye en az bir içki ekleyin"}>
                Yayına al
              </button>
            )}
          </div>
        </div>
        {!live && !hasItems && <p className="pn-msg err">Yayına almadan önce menüye en az bir içki ekleyin.</p>}
        {msg && <p className="pn-msg ok">{msg}</p>}
        {err && <p className="pn-msg err">{err}</p>}
      </header>

      {!live && link && (
        <section className="pn-share pn-preview-share">
          <p className="pn-share-title">
            <strong>Önizleme bağlantısı</strong> · {daysLeft(link.expiresAt)} gün geçerli
          </p>
          <p className="pn-hint">Hesabı olmayan biri de taslağı bu bağlantıyla görebilir: ortağınız, tasarımcınız, barmeniniz. Yayına alınca menünün asıl adresi açılır, bu bağlantı da oraya gider.</p>
          <code className="pn-url">{shared}</code>
          <div className="pn-row">
            <button
              className="btn small"
              onClick={async () => {
                await navigator.clipboard.writeText(shared);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
            >
              {copied ? "Kopyalandı" : "Kopyala"}
            </button>
            <a className="btn small ghost" href={`https://wa.me/?text=${encodeURIComponent(`${v.name} menüsünün taslağı (henüz yayında değil): ${shared}`)}`} target="_blank" rel="noreferrer">
              WhatsApp’ta gönder
            </a>
            <button className="pn-link" disabled={busy} onClick={renew}>
              Bağlantıyı yenile
            </button>
          </div>
          <small className="pn-hint">Yenilerseniz eski bağlantı kapanır.</small>
        </section>
      )}

      <div className="pn-seg pn-preview-switch" role="group" aria-label="Görünüm">
        <button className={view === "phone" ? "on" : ""} aria-pressed={view === "phone"} onClick={() => setView("phone")}>
          Telefon
        </button>
        <button className={view === "paper" ? "on" : ""} aria-pressed={view === "paper"} onClick={() => setView("paper")}>
          Basılı liste
        </button>
      </div>

      {ready && (
        <div className="pn-preview-grid" data-view={view}>
          <section className="pn-preview-pane pn-preview-phone" aria-label="Misafirin telefonu">
            <p className="pn-preview-label">
              <span>Misafirin telefonu</span>
              <a href={urls.menu} target="_blank" rel="noreferrer">
                Yeni sekmede aç ↗
              </a>
            </p>
            <div className="lp-phone pn-phone">
              <span className="lp-phone-btn a" aria-hidden />
              <span className="lp-phone-btn b" aria-hidden />
              <span className="lp-phone-btn c" aria-hidden />
              <div className="lp-phone-screen">
                <iframe key={`m${stamp}`} src={urls.menu} title={`${v.name} · misafir menüsü`} />
                <span className="lp-phone-island" aria-hidden />
              </div>
              <span className="lp-phone-glare" aria-hidden />
            </div>
          </section>

          <section className="pn-preview-pane pn-preview-paper" aria-label="Basılı fiyat listesi">
            <p className="pn-preview-label">
              <span>Basılı fiyat listesi · A4</span>
              <span className="pn-preview-links">
                <a href={urls.print} target="_blank" rel="noreferrer">
                  Yazdırmak için aç ↗
                </a>
                <a href={urls.cards} target="_blank" rel="noreferrer">
                  Masa kartları ↗
                </a>
              </span>
            </p>
            <div className="pn-paper" ref={paper}>
              <iframe key={`p${stamp}`} src={embedded} title={`${v.name} · basılı menü`} style={{ width: PAPER_W, height: `calc(100% / ${scale})`, transform: `scale(${scale})` }} />
            </div>
            {!live && <p className="pn-hint pn-small">Şimdiden basabilirsiniz. Listedeki ve masa kartlarındaki QR kod, menü yayına alındığında açılır.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
