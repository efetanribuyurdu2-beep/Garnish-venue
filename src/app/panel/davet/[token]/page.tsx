"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePanelUser } from "@/components/panel/PanelShell";
import { worldById } from "@/core/data/worlds";
import { acceptInvite, inviteInfo, signOut, teamError, type InviteInfo } from "@/lib/panel/db";
import { brandLang, nameLang } from "@/lib/i18n";
import { ROLE_HINT, ROLE_LABEL } from "@/lib/panel/labels";

/**
 * Where an invitation link lands. Signed out: who invited you to what, then sign in or open an
 * account with the invited address (and come back here). Signed in with that address: one tap to
 * join, then the bar's panel. Signed in with another address: say so, offer to switch.
 */
export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const user = usePanelUser();
  const router = useRouter();
  const [info, setInfo] = useState<InviteInfo | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    inviteInfo(token)
      .then(setInfo)
      .catch(() => setInfo(null));
  }, [token]);

  const here = `/panel/davet/${token}`;
  const auth = (mode: "in" | "up", email: string) => `/panel/giris?${new URLSearchParams({ ...(mode === "up" ? { kayit: "1" } : {}), email, next: here })}`;

  const join = async () => {
    setBusy(true);
    setErr("");
    try {
      const venueId = await acceptInvite(token);
      router.push(`/panel/${venueId}`);
    } catch (e) {
      setErr(teamError(e));
      setBusy(false);
    }
  };

  if (info === undefined) return <div className="pn-loading" aria-busy="true" />;
  if (info === null)
    return (
      <div className="pn-empty">
        <h1>Bu davet bulunamadı</h1>
        <p>Bağlantı iptal edilmiş ya da yenilenmiş olabilir. Bar sahibinden yeni bir bağlantı isteyin.</p>
        <Link className="btn ghost" href="/panel">
          Bar paneli
        </Link>
      </div>
    );

  const mine = user && user.email.toLowerCase() === info.email;
  return (
    <div className="pn-invite">
      <div className={`pn-invite-card wc-${info.world}`} data-world={info.world}>
        <span className="pn-venue-wall" aria-hidden />
        <span className="lp-world-emblem" aria-hidden />
        <p className="pn-eyebrow">
          Ekip daveti · <span lang={nameLang(worldById(info.world).name)}>{worldById(info.world).name.tr}</span>
        </p>
        {/* caps-only worlds: the bar's name keeps its own capitals (THE BLIND TIGER, not BLİND) */}
        <h1 lang={brandLang(info.venueName)}>{info.venueName}</h1>
        <p className="pn-invite-role">
          <strong>{ROLE_LABEL[info.role]}</strong> olarak davet edildiniz.
        </p>
        <p className="pn-invite-hint">{ROLE_HINT[info.role]}</p>
      </div>

      {info.status === "expired" && <p className="pn-msg err">Bu davetin süresi dolmuş. Bar sahibinden yeni bir bağlantı isteyin.</p>}

      {info.status === "used" &&
        (user ? (
          <>
            <p className="pn-msg ok">Bu davet kullanıldı. Kabul eden sizseniz bara buradan geçebilirsiniz.</p>
            <button className="btn pn-wide" disabled={busy} onClick={join}>
              Bara git
            </button>
          </>
        ) : (
          <p className="pn-msg err">Bu davet zaten kullanıldı.</p>
        ))}

      {info.status === "open" &&
        (!user ? (
          <>
            <p className="pn-sub">
              Kabul etmek için <strong>{info.email}</strong> adresiyle giriş yapın. Hesabınız yoksa bir dakikada açın.
            </p>
            <div className="pn-invite-actions">
              <Link className="btn" href={auth("up", info.email)}>
                Hesap aç
              </Link>
              <Link className="btn ghost" href={auth("in", info.email)}>
                Giriş yap
              </Link>
            </div>
          </>
        ) : mine ? (
          <button className="btn pn-wide" disabled={busy} onClick={join}>
            {busy ? "Bekleyin…" : "Daveti kabul et"}
          </button>
        ) : (
          <>
            <p className="pn-msg err">
              Bu davet <strong>{info.email}</strong> adresine gönderildi. Şu an <strong>{user.email}</strong> ile giriş yaptınız.
            </p>
            <button
              className="btn pn-wide"
              onClick={async () => {
                await signOut();
                router.replace(auth("in", info.email));
              }}
            >
              Hesap değiştir
            </button>
          </>
        ))}

      {err && <p className="pn-msg err">{err}</p>}
    </div>
  );
}
