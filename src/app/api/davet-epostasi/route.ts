import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { inviteEmail } from "@/lib/email/templates";
import { brandLang } from "@/lib/i18n";
import { siteOrigin } from "@/lib/siteUrl";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import type { WorldId } from "@/core/types";

/**
 * Sends a bar invitation by email (Resend). Off until RESEND_API_KEY and EMAIL_FROM are set (the panel then
 * keeps to copy / WhatsApp). The caller's own session decides: only an owner can read the bar's invitations
 * (RLS), so only an owner can have one sent, and only to the invited address. Resend's idempotency key lets
 * the same invitation out at most once every 10 minutes.
 */
export const dynamic = "force-dynamic";

const configured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export function GET() {
  return NextResponse.json({ configured: configured() });
}

export async function POST(req: Request) {
  if (!configured()) return fail(503, "not_configured");
  const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!jwt) return fail(401, "signed_out");
  const body = (await req.json().catch(() => null)) as { token?: unknown } | null;
  const token = body?.token;
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return fail(400, "bad_token");

  const db = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who } = await db.auth.getUser(jwt);
  if (!who.user) return fail(401, "signed_out");
  const { data: inv } = await db
    .from("venue_invites")
    .select("email, role, expires_at, accepted_at, venues(name, world)")
    .eq("token", token)
    .maybeSingle();
  if (!inv) return fail(403, "not_owner");
  if (inv.accepted_at || new Date(inv.expires_at) < new Date()) return fail(410, "closed");
  const venue = (Array.isArray(inv.venues) ? inv.venues[0] : inv.venues) as { name: string; world: WorldId } | null;
  if (!venue) return fail(403, "not_owner");

  const mail = inviteEmail({
    venue: venue.name,
    venueLang: brandLang(venue.name),
    world: venue.world,
    role: inv.role as "manager" | "staff",
    email: inv.email,
    link: `${await siteOrigin()}/panel/davet/${token}`,
    expires: new Date(inv.expires_at),
    from: who.user.email,
  });
  const r = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `invite-${token}-${Math.floor(Date.now() / 600_000)}`,
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [inv.email],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      reply_to: who.user.email,
      tags: [{ name: "kind", value: "invite" }],
    }),
  }).catch(() => null);
  if (!r?.ok) {
    console.error("invite email failed", r?.status, r ? await r.text().catch(() => "") : "network");
    return fail(502, "send_failed");
  }
  return NextResponse.json({ sent: true, to: inv.email });
}
