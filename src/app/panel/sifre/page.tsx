"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePanelUser } from "@/components/panel/PanelShell";
import { setPassword } from "@/lib/panel/db";

const ERR: Record<string, string> = {
  "New password should be different from the old password.": "Yeni şifre eskisiyle aynı olamaz.",
  "Auth session missing!": "Oturumunuz kapanmış. Yeni bir şifre bağlantısı isteyin.",
};

/**
 * A new password: opened from the reset email (through /panel/dogrula, signed in by the link) or from the
 * panel header. Signed out (the link failed, or Supabase sent an error back), it says so and offers a new link.
 */
export default function NewPasswordPage() {
  const user = usePanelUser();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [linkError, setLinkError] = useState(false);
  useEffect(() => {
    // Supabase's own links come back with ?error=… or #error=… when they have expired
    setLinkError(/[?#&]error(_code)?=/.test(location.search + location.hash));
  }, []);

  if (!user)
    return (
      <div className="pn-auth">
        <p className="pn-eyebrow" lang="en">Garnish Venue</p>
        <h1>{linkError ? "Bu bağlantı artık geçerli değil." : "Şifrenizi yenileyin."}</h1>
        <p className="pn-sub">Yeni şifre belirlemek için e-postanıza gelen bağlantıyı kullanın. Bağlantılar bir saat geçerlidir ve bir kez kullanılır.</p>
        <div className="pn-auth-actions">
          <Link className="btn" href="/panel/giris?sifre=1">
            Yeni bağlantı iste
          </Link>
          <Link className="pn-link" href="/panel/giris">
            Girişe dön
          </Link>
        </div>
      </div>
    );

  const short = pw.length > 0 && pw.length < 8;
  const differ = again.length > 0 && again !== pw;
  return (
    <div className="pn-auth">
      <p className="pn-eyebrow" lang="en">Garnish Venue</p>
      <h1>{done ? "Şifreniz değişti." : "Yeni şifrenizi belirleyin."}</h1>
      <p className="pn-sub">{done ? "Bundan sonra bu şifreyle giriş yapacaksınız." : `${user.email} hesabı için.`}</p>
      {done ? (
        <div className="pn-auth-actions">
          <Link className="btn" href="/panel">
            Panele git
          </Link>
        </div>
      ) : (
        <form
          className="pn-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pw.length < 8 || pw !== again) return;
            setBusy(true);
            setErr("");
            try {
              await setPassword(pw);
              setDone(true);
              setTimeout(() => router.replace("/panel"), 2500);
            } catch (x) {
              const m = (x as Error).message;
              setErr(ERR[m] ?? (m.includes("Password") ? "Şifre en az 8 karakter olmalı." : m));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="pn-field">
            <span>Yeni şifre</span>
            <input className="input" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={short} aria-describedby="pw-hint" aria-label="Yeni şifre" />
            <small id="pw-hint" className={short ? "pn-bad" : undefined}>
              En az 8 karakter.
            </small>
          </label>
          <label className="pn-field">
            <span>Yeni şifre (tekrar)</span>
            <input className="input" type="password" autoComplete="new-password" minLength={8} required value={again} onChange={(e) => setAgain(e.target.value)} aria-invalid={differ} aria-label="Yeni şifre (tekrar)" />
            {differ && (
              <small className="pn-bad" role="alert">
                İki şifre aynı değil.
              </small>
            )}
          </label>
          {err && <p className="pn-msg err">{err}</p>}
          <button className="btn pn-wide" disabled={busy || pw.length < 8 || pw !== again}>
            {busy ? "Bekleyin…" : "Şifreyi kaydet"}
          </button>
        </form>
      )}
    </div>
  );
}
