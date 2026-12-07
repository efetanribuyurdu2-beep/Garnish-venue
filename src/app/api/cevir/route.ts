import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { libraryText, sameEverywhere } from "@/lib/library";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { prompt, readAsks, readReply, remaining, schema, SYSTEM, type Drafted } from "@/lib/translate";

/**
 * "Çevir": drafts of a bar's own texts in its other languages, for the panel.
 * Off until ANTHROPIC_API_KEY is set (the panel then hides the button). The
 * caller's session decides: only an owner or a manager of the bar (the languages
 * are any of the seven: a bar may be choosing them in Ayarlar). The Garnish library
 * answers first; Claude drafts the rest. Nothing is saved here: the drafts go
 * back into the panel's fields for the bar to read.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const configured = () => Boolean(process.env.ANTHROPIC_API_KEY);
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** a light brake per account and server instance: 40 requests an hour */
const recent = new Map<string, number[]>();
function allowed(user: string) {
  const now = Date.now();
  const list = (recent.get(user) ?? []).filter((t) => now - t < 3_600_000);
  if (list.length >= 40) return false;
  list.push(now);
  recent.set(user, list);
  return true;
}

export function GET() {
  return NextResponse.json({ configured: configured() });
}

export async function POST(req: Request) {
  if (!configured()) return fail(503, "not_configured");
  const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!jwt) return fail(401, "signed_out");
  const body = (await req.json().catch(() => null)) as { venue?: unknown; texts?: unknown } | null;
  if (typeof body?.venue !== "string" || !/^[0-9a-f-]{36}$/.test(body.venue)) return fail(400, "bad_request");

  const db = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who } = await db.auth.getUser(jwt);
  if (!who.user) return fail(401, "signed_out");
  const [{ data: member }, { data: venue }] = await Promise.all([
    db.from("venue_members").select("role").eq("venue_id", body.venue).eq("user_id", who.user.id).maybeSingle(),
    db.from("venues").select("name").eq("id", body.venue).maybeSingle(),
  ]);
  if (!venue || !member || !["owner", "manager"].includes(member.role)) return fail(403, "not_allowed");

  const asks = readAsks(body.texts);
  if (!asks) return fail(400, "bad_request");
  if (!allowed(who.user.id)) return fail(429, "too_many");

  // the library first: a line the bar took from Garnish keeps the library's words
  const drafts: Drafted[] = [];
  for (const a of asks)
    for (const l of a.langs) {
      const lib = a.en && l !== "en" ? libraryText(a.en, l) ?? (a.kind === "name" && sameEverywhere(a.en) ? a.en : undefined) : undefined;
      if (lib) drafts.push({ id: a.id, lang: l, text: lib, source: "library" });
    }
  const rest = remaining(asks, drafts);
  if (!rest.length) return NextResponse.json({ drafts });

  const client = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
    // tests point this at a stand-in; production leaves it unset
    baseURL: process.env.TRANSLATE_API_URL || "https://api.anthropic.com",
    maxRetries: 1,
    timeout: 55_000,
  });
  try {
    const msg = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: schema(rest) } },
      system: SYSTEM,
      messages: [{ role: "user", content: prompt(rest, venue.name) }],
    });
    if (msg.stop_reason === "refusal") return fail(422, "refused");
    if (msg.stop_reason === "max_tokens") return fail(413, "too_long");
    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const ai = readReply(text, rest);
    if (!ai.length) return fail(502, "failed");
    return NextResponse.json({ drafts: [...drafts, ...ai] });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail(429, "busy");
    if (e instanceof Anthropic.APIError) console.error("translate failed", e.status, e.message);
    else console.error("translate failed", e);
    return fail(502, "failed");
  }
}
