"use client";

/**
 * Everything the bar panel reads and writes, through the signed-in member's
 * Supabase session. Row-level security decides what is allowed; these are thin.
 */
import type { MenuLang } from "@/core/types";
import type { MenuItem, MenuSection, Venue } from "@/domain/types";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { itemFrom, itemTo, sectionFrom, venueFrom, venueTo } from "@/lib/supabase/rows";
import type { L, WorldId } from "@/core/types";
import { describe, suggestedPrice, worldExtras, worldStarter } from "@/repo/demo";
import { isZeroCocktail } from "@/core/zero";
import { atelierLine } from "@/lib/atelier";
import { shownOf, type PrintStatus, type Shown } from "@/lib/compliance";
import { DEFAULT_SETTINGS, type CostSettings, type IngredientCost, type ItemCost } from "@/lib/cost";
import type { Ask, Drafted } from "@/lib/translate";

export type Role = "owner" | "manager" | "staff";
export type PanelVenue = Venue & { published: boolean };

let _db: ReturnType<typeof supabaseBrowser> | null = null;
export const db = () => (_db ??= supabaseBrowser());

const must = <T,>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

// ───────────── account
export async function currentUser() {
  const { data } = await db().auth.getUser();
  return data.user;
}
export async function signIn(email: string, password: string) {
  const { error } = await db().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}
/** `next`: where the confirmation link should land (an invitation, say); a panel path. */
export async function signUp(email: string, password: string, next = "/panel") {
  const { data, error } = await db().auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}${next}` } });
  if (error) throw new Error(error.message);
  return { needsConfirmation: !data.session };
}
export async function signOut() {
  await db().auth.signOut();
}
/** a password reset link to this address (if it has an account; Supabase does not say) */
export async function requestPasswordReset(email: string) {
  const { error } = await db().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/panel/sifre` });
  if (error) throw new Error(error.message);
}
export type LinkType = "email" | "recovery" | "email_change" | "signup" | "magiclink" | "invite";
/** an email's link (our templates: a token hash), on any device; signs the member in */
export async function verifyLink(tokenHash: string, type: LinkType) {
  const { error } = await db().auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) throw new Error(error.message);
}
/** whether the server can send email (Resend configured); until then invitations go by link */
export async function emailConfigured() {
  return fetch("/api/davet-epostasi")
    .then((r) => r.json())
    .then((j) => Boolean(j.configured))
    .catch(() => false);
}
const SEND_ERR: Record<string, string> = {
  not_configured: "E-posta gönderimi henüz açık değil.",
  not_owner: "Davetleri yalnızca barın sahibi gönderebilir.",
  closed: "Bu davet kullanılmış ya da süresi dolmuş.",
  send_failed: "E-posta gönderilemedi. Bağlantıyı kopyalayıp gönderin.",
  signed_out: "Oturumunuz kapanmış. Yeniden giriş yapın.",
};
/** the invitation by email, to the invited address (owners only; the server checks) */
export async function sendInviteEmail(token: string) {
  const { data } = await db().auth.getSession();
  const r = await fetch("/api/davet-epostasi", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ token }),
  }).catch(() => null);
  if (!r?.ok) {
    const code = r ? ((await r.json().catch(() => ({}))) as { error?: string }).error : undefined;
    throw new Error(SEND_ERR[code ?? "send_failed"] ?? SEND_ERR.send_failed);
  }
}
export async function setPassword(password: string) {
  const { error } = await db().auth.updateUser({ password });
  if (error) throw new Error(error.message);
}

// ───────────── venues
export async function myVenues(): Promise<{ venue: PanelVenue; role: Role }[]> {
  const user = await currentUser();
  if (!user) return [];
  const rows = must(await db().from("venue_members").select("role, venues(*)").eq("user_id", user.id));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (rows as any[]).filter((r) => r.venues).map((r) => ({ venue: venueFrom(r.venues), role: r.role as Role }));
}
export async function slugAvailable(slug: string) {
  return must(await db().rpc("slug_available", { p_slug: slug })) as boolean;
}
export async function createVenue(slug: string, name: string, city: string, world: string): Promise<PanelVenue> {
  const row = must(await db().rpc("create_venue", { p_slug: slug, p_name: name, p_city: city, p_world: world }));
  return venueFrom(row);
}
export async function saveVenue(id: string, patch: Partial<PanelVenue>) {
  must(await db().from("venues").update(venueTo(patch)).eq("id", id));
}

export interface Workspace {
  venue: PanelVenue;
  role: Role;
  sections: MenuSection[];
  items: MenuItem[];
}
export async function loadWorkspace(venueId: string): Promise<Workspace | null> {
  const user = await currentUser();
  if (!user) return null;
  const [v, m, s, i] = await Promise.all([
    db().from("venues").select("*").eq("id", venueId).maybeSingle(),
    db().from("venue_members").select("role").eq("venue_id", venueId).eq("user_id", user.id).maybeSingle(),
    db().from("menu_sections").select("*").eq("venue_id", venueId).order("position"),
    db().from("menu_items").select("*").eq("venue_id", venueId).order("position"),
  ]);
  if (!v.data || !m.data) return null;
  return { venue: venueFrom(v.data), role: m.data.role as Role, sections: (s.data ?? []).map(sectionFrom), items: (i.data ?? []).map(itemFrom) };
}

// ───────────── sections
export async function addSection(venueId: string, title: L, position: number) {
  return sectionFrom(must(await db().from("menu_sections").insert({ venue_id: venueId, title, position }).select().single()));
}
export async function saveSection(id: string, patch: { title?: L; note?: L | null; position?: number }) {
  must(await db().from("menu_sections").update(patch).eq("id", id));
}
export async function deleteSection(id: string) {
  must(await db().from("menu_sections").delete().eq("id", id));
}

// ───────────── items
export async function saveItem(item: Partial<MenuItem> & { venueId: string }): Promise<MenuItem> {
  const row = itemTo(item);
  const q = item.id ? db().from("menu_items").update(row).eq("id", item.id) : db().from("menu_items").insert(row);
  return itemFrom(must(await q.select().single()));
}
export async function deleteItem(id: string) {
  must(await db().from("menu_items").delete().eq("id", id));
}
export async function setAvailable(id: string, available: boolean) {
  must(await db().rpc("set_item_available", { item: id, is_available: available }));
}
export async function setPositions(table: "menu_items" | "menu_sections", ids: string[]) {
  await Promise.all(ids.map((id, position) => db().from(table).update({ position }).eq("id", id)));
}

// ───────────── prices
export async function reprice(venueId: string, percent: number, stepKurus: number, sectionId: string | null, includeZero: boolean) {
  return must(await db().rpc("reprice", { p_venue: venueId, p_percent: percent, p_step: stepKurus, p_section: sectionId, p_include_zero: includeZero })) as number;
}
export interface PriceRow {
  id: number;
  itemId: string;
  field: "price" | "zero_price";
  oldPrice: number | null;
  newPrice: number | null;
  at: string;
}
export async function priceHistory(venueId: string, limit = 200): Promise<PriceRow[]> {
  const rows = must(await db().from("price_history").select("*").eq("venue_id", venueId).order("changed_at", { ascending: false }).limit(limit));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (rows as any[]).map((r) => ({ id: r.id, itemId: r.item_id, field: r.field, oldPrice: r.old_price, newPrice: r.new_price, at: r.changed_at }));
}

// ───────────── the team
export interface Member {
  userId: string;
  email: string;
  role: Role;
  joinedAt: string;
}
export interface Invite {
  id: string;
  email: string;
  role: Role;
  token: string;
  createdAt: string;
  expiresAt: string;
}
export interface InviteInfo {
  venueId: string;
  venueName: string;
  world: WorldId;
  role: Role;
  email: string;
  status: "open" | "used" | "expired";
}
/** Database messages → what the panel says. */
export const TEAM_ERR: Record<string, string> = {
  "not allowed": "Bunu yalnızca barın sahibi yapabilir.",
  "already a member": "Bu kişi zaten ekipte.",
  "bad email": "Geçerli bir e-posta adresi yazın.",
  "bad role": "Davetle yalnızca yönetici ya da personel eklenebilir.",
  "last owner": "Barın en az bir sahibi olmalı. Önce başka birini sahip yapın.",
  "invite not found": "Bu davet bulunamadı. Bağlantı iptal edilmiş ya da yenilenmiş olabilir.",
  "invite used": "Bu davet zaten kullanıldı.",
  "invite expired": "Bu davetin süresi dolmuş. Bar sahibinden yeni bir bağlantı isteyin.",
  "wrong email": "Bu davet başka bir e-posta adresine gönderildi.",
};
export const teamError = (e: unknown) => {
  const m = (e as Error).message;
  return Object.entries(TEAM_ERR).find(([k]) => m.includes(k))?.[1] ?? m;
};

export async function team(venueId: string): Promise<Member[]> {
  const rows = must(await db().rpc("venue_team", { p_venue: venueId })) as { user_id: string; email: string; role: Role; joined_at: string }[];
  return rows.map((r) => ({ userId: r.user_id, email: r.email, role: r.role, joinedAt: r.joined_at }));
}
export async function openInvites(venueId: string): Promise<Invite[]> {
  const rows = must(
    await db().from("venue_invites").select("id, email, role, token, created_at, expires_at").eq("venue_id", venueId).is("accepted_at", null).order("created_at", { ascending: false }),
  ) as { id: string; email: string; role: Role; token: string; created_at: string; expires_at: string }[];
  return rows.map((r) => ({ id: r.id, email: r.email, role: r.role, token: r.token, createdAt: r.created_at, expiresAt: r.expires_at }));
}
/** Creates (or renews) an invitation and returns its token; the link is /panel/davet/<token>. */
export async function inviteMember(venueId: string, email: string, role: "manager" | "staff") {
  return must(await db().rpc("invite_member", { p_venue: venueId, p_email: email, p_role: role })) as string;
}
export async function revokeInvite(id: string) {
  must(await db().from("venue_invites").delete().eq("id", id));
}
export async function setMemberRole(venueId: string, userId: string, role: Role) {
  must(await db().from("venue_members").update({ role }).eq("venue_id", venueId).eq("user_id", userId));
}
/** Removes someone from the team (owners), or yourself (anyone). */
export async function removeMember(venueId: string, userId: string) {
  must(await db().from("venue_members").delete().eq("venue_id", venueId).eq("user_id", userId));
}
export async function inviteInfo(token: string): Promise<InviteInfo | null> {
  const rows = must(await db().rpc("invite_info", { p_token: token })) as { venue_id: string; venue_name: string; world: WorldId; role: Role; email: string; status: InviteInfo["status"] }[];
  const r = rows[0];
  return r ? { venueId: r.venue_id, venueName: r.venue_name, world: r.world, role: r.role, email: r.email, status: r.status } : null;
}
export async function acceptInvite(token: string) {
  return must(await db().rpc("accept_invite", { p_token: token })) as string;
}
export const inviteLink = (token: string) => `${location.origin}/panel/davet/${token}`;

// ───────────── a new bar starts with its world's menu
/**
 * Adds the world's own menu after what is already there: its collection, the
 * classics, alcohol-free, then its kitchen & cellar (wine, spirits, meze…).
 * Lines whose address is already on the menu are skipped. Returns the number of lines.
 */
export async function seedWorldMenu(venueId: string, world: WorldId, startPosition = 0): Promise<number> {
  const starter = worldStarter(world);
  const taken = new Set(((must(await db().from("menu_items").select("slug").eq("venue_id", venueId)) as { slug: string }[]) ?? []).map((r) => r.slug));
  let count = 0;
  for (const [si, sec] of starter.entries()) {
    const fresh = sec.drinks.filter(({ c }) => !taken.has(c.id));
    if (!fresh.length) continue;
    const section = await addSection(venueId, sec.title, startPosition + si);
    if (sec.note) await saveSection(section.id, { note: sec.note });
    const rows = fresh.map(({ c, signature }, i) => {
      const price = suggestedPrice(world, c, signature);
      return itemTo({
        venueId,
        sectionId: section.id,
        slug: c.id,
        name: c.name,
        description: describe(c.parts),
        story: c.story,
        price: price * 100,
        zeroPrice: sec.key === "sig" && !isZeroCocktail(c) && i < 3 ? Math.round((price * 0.62) / 10) * 1000 : undefined,
        recipe: { parts: c.parts, method: c.method, glass: c.glass, ice: c.ice, garnish: c.garnish },
        kind: "cocktail",
        available: true,
        featured: sec.key === "sig" && i === 0,
        extraAllergens: [],
        libraryId: c.id,
        position: i,
      });
    });
    // the guest Atelier's line, last among the signatures; rows may differ in columns, so missing ones take the table's default (defaultToNull: false) (the bar can price it, or switch it off like any line)
    if (sec.key === "sig" && !taken.has(atelierLine(world).slug)) rows.push(itemTo({ ...atelierLine(world), venueId, sectionId: section.id, available: true, extraAllergens: [], position: rows.length }));
    must(await db().from("menu_items").insert(rows, { defaultToNull: false }));
    count += rows.length;
  }
  for (const [ei, sec] of worldExtras(world).entries()) {
    const fresh = sec.items.filter((x) => !taken.has(x.slug));
    if (!fresh.length) continue;
    const section = await addSection(venueId, sec.title, startPosition + starter.length + ei);
    if (sec.note) await saveSection(section.id, { note: sec.note });
    const rows = fresh.map((x, i) => itemTo({ ...x, venueId, sectionId: section.id, available: true, position: i }));
    must(await db().from("menu_items").insert(rows, { defaultToNull: false }));
    count += rows.length;
  }
  return count;
}

// ───────────── draft preview (0006_preview.sql)
export interface PreviewLink {
  token: string;
  expiresAt: string;
}
/** The bar's private preview link (owners and managers): made when missing, kept while it has more than a day; `renew` ends the old one. */
export async function previewLink(venueId: string, renew = false): Promise<PreviewLink> {
  const rows = must(await db().rpc("preview_link", { p_venue: venueId, p_renew: renew })) as { token: string; expires_at: string }[];
  return { token: rows[0].token, expiresAt: rows[0].expires_at };
}
/** Where a bar's menu, printed list and table cards open: the live addresses, or the draft's through its token. */
export const menuUrls = (slug: string, token?: string) => {
  const q = token ? `?taslak=${token}` : "";
  return {
    menu: `/v/${slug}${q}`,
    print: `/yazdir/${slug}${q}`,
    cards: `/yazdir/${slug}/qr${q}`,
  };
};

// ───────────── compliance (0007_compliance.sql)
/** Confirms lines' ingredients and allergens (owners and managers), recording what the panel showed. Returns how many. */
export async function verifyItems(venueId: string, items: MenuItem[]) {
  const checks = items.map((it) => ({ item: it.id, shown: shownOf(it) }));
  return must(await db().rpc("verify_items", { p_venue: venueId, p_checks: checks })) as number;
}
export interface CheckRow {
  id: number;
  itemId: string;
  at: string;
  by: string | null;
  shown: Shown;
}
/** Every confirmation, newest first. */
export async function checkLog(venueId: string, limit = 1000): Promise<CheckRow[]> {
  const rows = must(await db().from("item_checks").select("id, item_id, checked_at, checked_by, shown").eq("venue_id", venueId).order("checked_at", { ascending: false }).limit(limit));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (rows as any[]).map((r) => ({ id: r.id, itemId: r.item_id, at: r.checked_at, by: r.checked_by, shown: r.shown }));
}
/** The printed list was printed (any member): the database keeps what it said. */
export async function recordPrint(venueId: string, lang: MenuLang, paper: "world" | "light" | "elsewhere") {
  return must(await db().rpc("record_print", { p_venue: venueId, p_lang: lang, p_paper: paper })) as string;
}
export async function printStatus(venueId: string): Promise<PrintStatus> {
  return must(await db().rpc("print_status", { p_venue: venueId })) as PrintStatus;
}
export interface PrintRun {
  id: number;
  at: string;
  by: string | null;
  lang: MenuLang;
  paper: "world" | "light" | "elsewhere";
}
export async function printRuns(venueId: string, limit = 100): Promise<PrintRun[]> {
  const rows = must(await db().from("print_runs").select("id, printed_at, printed_by, lang, paper").eq("venue_id", venueId).order("printed_at", { ascending: false }).limit(limit));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (rows as any[]).map((r) => ({ id: r.id, at: r.printed_at, by: r.printed_by, lang: r.lang, paper: r.paper }));
}

// ───────────── cost and margin (0008_costs.sql): owners and managers only
export interface Costs {
  settings: CostSettings;
  ingredients: Map<string, IngredientCost>;
  items: Map<string, ItemCost>;
}
const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));
export async function loadCosts(venueId: string): Promise<Costs> {
  const [f, g, i] = await Promise.all([
    db().from("venue_finance").select("*").eq("venue_id", venueId).maybeSingle(),
    db().from("ingredient_costs").select("*").eq("venue_id", venueId),
    db().from("item_costs").select("*").eq("venue_id", venueId),
  ]);
  if (f.error || g.error || i.error) throw new Error((f.error ?? g.error ?? i.error)!.message);
  const s = f.data;
  return {
    settings: s ? { vatAlcohol: Number(s.vat_alcohol), vatOther: Number(s.vat_other), target: Number(s.target), extra: Number(s.extra) } : { ...DEFAULT_SETTINGS },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ingredients: new Map((g.data as any[]).map((r) => [r.ingredient_id, { id: r.ingredient_id, unitMl: num(r.unit_ml), unitPrice: num(r.unit_price), usePrice: num(r.use_price), updatedAt: r.updated_at }])),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: new Map((i.data as any[]).map((r) => [r.item_id, { itemId: r.item_id, cost: num(r.cost), altCost: num(r.alt_cost), updatedAt: r.updated_at }])),
  };
}
export async function saveCostSettings(venueId: string, s: CostSettings) {
  must(await db().from("venue_finance").upsert({ venue_id: venueId, vat_alcohol: s.vatAlcohol, vat_other: s.vatOther, target: s.target, extra: s.extra }));
}
/** Upserts bottle prices; a row left with nothing in it is removed. */
export async function saveIngredientCosts(venueId: string, rows: IngredientCost[]) {
  const empty = rows.filter((r) => r.unitPrice === undefined && r.usePrice === undefined).map((r) => r.id);
  const keep = rows.filter((r) => !empty.includes(r.id));
  if (keep.length)
    must(
      await db()
        .from("ingredient_costs")
        .upsert(keep.map((r) => ({ venue_id: venueId, ingredient_id: r.id, unit_ml: r.unitPrice === undefined ? null : (r.unitMl ?? null), unit_price: r.unitPrice ?? null, use_price: r.usePrice ?? null }))),
    );
  if (empty.length) must(await db().from("ingredient_costs").delete().eq("venue_id", venueId).in("ingredient_id", empty));
}
export async function saveItemCost(venueId: string, itemId: string, cost: number | undefined, altCost: number | undefined) {
  if (cost === undefined && altCost === undefined) must(await db().from("item_costs").delete().eq("item_id", itemId));
  else must(await db().from("item_costs").upsert({ item_id: itemId, venue_id: venueId, cost: cost ?? null, alt_cost: altCost ?? null }));
}

// ───────────── menu analytics (0009_analytics.sql): owners and managers only
export interface VenueStats {
  days: number;
  since: string;
  first: string | null; // the bar's first counted event ever
  visits: number;
  qr: number;
  views: number;
  viewers: number;
  prev: { visits: number; views: number };
  daily: { day: string; visits: number; views: number }[];
  heat: { dow: number; hour: number; visits: number }[]; // ISO weekday 1 = Monday, Istanbul time
  items: { item: string; views: number; zero: number; visits: number }[];
  tables: { table: string; visits: number }[];
  langs: { lang: string; visits: number }[];
  prefs: { pref: string; visits: number }[];
  moods: { mood: string; n: number }[];
  atelier: { visits: number; shown: number };
}
/** null: the database has no 0009 yet */
export async function loadStats(venueId: string, days: number): Promise<VenueStats | null> {
  const { data, error } = await db().rpc("venue_stats", { p_venue: venueId, p_days: days });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") return null;
    throw new Error(error.message);
  }
  return data as VenueStats;
}

// ───────────── "Çevir": drafts of the bar's own texts (src/app/api/cevir)
const TRANSLATE_ERR: Record<string, string> = {
  not_configured: "Otomatik çeviri henüz açık değil.",
  not_allowed: "Çeviriyi yalnızca barın sahibi ve yöneticileri kullanabilir.",
  bad_request: "Bu metinler çevrilemedi. Uzun bir metni kısaltıp yeniden deneyin.",
  too_many: "Bir saatte çok sayıda çeviri istendi. Biraz sonra yeniden deneyin.",
  busy: "Çeviri hizmeti şu an yoğun. Bir dakika sonra yeniden deneyin.",
  refused: "Bu metin otomatik çevrilemedi. Elle yazabilirsiniz.",
  too_long: "Metinler çok uzun. Birkaç alanı ayrı ayrı çevirin.",
  failed: "Çeviri yapılamadı. Yeniden deneyin.",
  signed_out: "Oturumunuz kapanmış. Yeniden giriş yapın.",
};
export async function translateConfigured(): Promise<boolean> {
  const r = await fetch("/api/cevir").catch(() => null);
  return Boolean(r?.ok && ((await r.json().catch(() => ({}))) as { configured?: boolean }).configured);
}
export async function translateTexts(venueId: string, texts: Ask[]): Promise<Drafted[]> {
  const { data } = await db().auth.getSession();
  const r = await fetch("/api/cevir", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ venue: venueId, texts }),
  }).catch(() => null);
  const j = r ? ((await r.json().catch(() => ({}))) as { drafts?: Drafted[]; error?: string }) : {};
  if (!r?.ok || !j.drafts) throw new Error(TRANSLATE_ERR[j.error ?? "failed"] ?? TRANSLATE_ERR.failed);
  return j.drafts;
}
