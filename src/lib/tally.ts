/**
 * Anonymous menu analytics, guest side. A real bar's guest pages mount <Tally> (demo bars and
 * draft previews do not), which starts counting for that menu; anything on the page can then call
 * `tally()`. Events wait a moment and go out together to /api/olay (a beacon, so leaving the page
 * does not lose them). No cookie, no account, nothing about the guest: a visit is a random id kept
 * for this browser tab only, plus the table from the card's QR and the language.
 */
import { readTable, rememberTable } from "./guestPrefs";

export type TallyKind = "open" | "view" | "prefs" | "suggest" | "atelier";
type Event = { k: TallyKind; item?: string; d?: string; t?: string; l?: string; s?: string };

interface Context {
  slug: string;
  visit: string;
  table?: string;
  lang: string;
  src: "qr" | "link";
}

let ctx: Context | null = null;
let mounted = 0;
let queue: Event[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

const visitKey = (slug: string) => `garnish-venue:visit:${slug}`;
const srcKey = (slug: string) => `garnish-venue:src:${slug}`;

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  const b = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function stored(key: string, make: () => string) {
  try {
    const v = sessionStorage.getItem(key);
    if (v) return v;
    const n = make();
    sessionStorage.setItem(key, n);
    return n;
  } catch {
    return make();
  }
}

/** Start counting for a real bar's menu; returns the stop function (for an effect's cleanup). */
export function startTally(slug: string, base: string, lang: string) {
  rememberTable(base);
  const table = readTable(base) || undefined;
  // a visit that began from a table card's QR (`?masa=`) stays a QR visit for the tab
  const src = stored(srcKey(slug), () => (new URLSearchParams(location.search).has("masa") ? "qr" : "link")) === "qr" ? "qr" : "link";
  ctx = { slug, visit: stored(visitKey(slug), newId), table, lang, src };
  mounted++;
  if (!listening) {
    listening = true;
    addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }
  return () => {
    mounted--;
    if (mounted <= 0) {
      flush();
      ctx = null;
      mounted = 0;
    }
  };
}

/** Count something the guest did. Does nothing outside a real bar's menu. */
export function tally(k: TallyKind, data: { item?: string; d?: string } = {}) {
  if (!ctx) return;
  queue.push({ k, ...data, t: ctx.table, l: ctx.lang, ...(k === "open" ? { s: ctx.src } : {}) });
  if (queue.length >= 20) flush();
  else {
    clearTimeout(timer);
    timer = setTimeout(flush, 2500);
  }
}

export function flush() {
  clearTimeout(timer);
  if (!ctx || !queue.length) return;
  const body = JSON.stringify({ venue: ctx.slug, visit: ctx.visit, events: queue.splice(0, 30) });
  if (queue.length) timer = setTimeout(flush, 500);
  try {
    // text/plain keeps the beacon a simple request
    if (navigator.sendBeacon?.("/api/olay", new Blob([body], { type: "text/plain" }))) return;
  } catch {}
  fetch("/api/olay", { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => {});
}
