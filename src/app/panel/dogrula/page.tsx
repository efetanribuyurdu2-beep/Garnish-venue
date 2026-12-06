"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { verifyLink, type LinkType } from "@/lib/panel/db";
import { safeNext } from "@/lib/panel/labels";

const TYPES: LinkType[] = ["email", "recovery", "email_change", "signup", "magiclink", "invite"];

/** where to go after the link: a panel path, or a full address on this site (Supabase's RedirectTo) */
function target(next: string | null) {
  if (!next) return "/panel";
  if (next.startsWith("/")) return safeNext(next);
  try {
    const u = new URL(next);
    return u.origin === location.origin ? safeNext(u.pathname) : "/panel";
  } catch {
    return "/panel";
  }
}

/**
 * The landing page of every account email (supabase/templates): checks the token hash with Supabase, which
 * signs the member in, then goes on (a new password, an invitation, the panel). Works on any device.
 */
export default function VerifyLinkPage() {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "bad">("checking");
  const [type, setType] = useState<LinkType | null>(null);
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const q = new URLSearchParams(location.search);
    const hash = q.get("token_hash");
    const t = q.get("type") as LinkType | null;
    setType(t);
    if (!hash || !t || !TYPES.includes(t)) return setState("bad");
    verifyLink(hash, t).then(
      () => router.replace(target(q.get("next"))),
      () => setState("bad"),
    );
  }, [router]);

  if (state === "checking")
    return (
      <div className="pn-auth" aria-busy="true">
        <p className="pn-eyebrow" lang="en">Garnish Venue</p>
        <h1>Bağlantınız açılıyor…</h1>
      </div>
    );
  const recovery = type === "recovery";
  return (
    <div className="pn-auth">
      <p className="pn-eyebrow" lang="en">Garnish Venue</p>
      <h1>Bu bağlantı artık geçerli değil.</h1>
      <p className="pn-sub">E-postalardaki bağlantılar bir saat geçerlidir ve bir kez kullanılır. {recovery ? "Yeni bir şifre bağlantısı isteyin." : "Giriş yapıp yeniden deneyin."}</p>
      <div className="pn-auth-actions">
        {recovery ? (
          <Link className="btn" href="/panel/giris?sifre=1">
            Yeni bağlantı iste
          </Link>
        ) : (
          <Link className="btn" href="/panel/giris">
            Giriş yap
          </Link>
        )}
      </div>
    </div>
  );
}
