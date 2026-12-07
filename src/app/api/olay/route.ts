import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/env";

/**
 * Guest menu events (src/lib/tally.ts) on their way to the database: log_events() decides what counts
 * (published bars only, known kinds, the bar's own drinks, limits per visit). Nothing about the guest is
 * read or kept here: not the address, not the browser. Always answers 204, so a guest never sees an error.
 */
export const dynamic = "force-dynamic";

const done = () => new Response(null, { status: 204 });

export async function POST(req: Request) {
  if (!supabaseConfigured()) return done();
  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > 16_000) return done();
  let body: { venue?: unknown; visit?: unknown; events?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return done();
  }
  const { venue, visit, events } = body;
  if (typeof venue !== "string" || !/^[a-z0-9-]{1,60}$/.test(venue)) return done();
  if (typeof visit !== "string" || !/^[0-9a-f-]{36}$/i.test(visit)) return done();
  if (!Array.isArray(events) || !events.length) return done();
  const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  await db.rpc("log_events", { p_slug: venue, p_visit: visit, p_events: events.slice(0, 30) }).then(
    () => undefined,
    () => undefined,
  );
  return done();
}
