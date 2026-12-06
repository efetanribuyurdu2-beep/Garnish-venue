"use client";

import { useEffect, useState } from "react";
import { requestPasswordReset, signIn, signUp } from "@/lib/panel/db";
import { safeNext } from "@/lib/panel/labels";

const ERR: Record<string, string> = {
  "Invalid login credentials": "E-posta ya da şifre hatalı.",
  "Email not confirmed": "E-postanızı henüz onaylamadınız. Gelen kutunuzdaki bağlantıya dokunun.",
  "User already registered": "Bu e-postayla zaten bir hesap var. Giriş yapın.",
  "email rate limit exceeded": "Şu an çok fazla e-posta istendi. Biraz sonra yeniden deneyin.",
};
const errText = (m: string) =>
  ERR[m] ?? (m.includes("Password") ? "Şifre en az 8 karakter olmalı." : m.startsWith("For security purposes") ? "Az önce bir bağlantı istendi. Bir dakika bekleyip yeniden deneyin." : m);

export default function SignInPage() {
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "err" | "ok"; text: string } | null>(null);
  // an invitation sends people here with its address, whether they need an account, and where to come back to
  const [next, setNext] = useState("/panel");
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get("email")) setEmail(q.get("email")!);
    if (q.get("kayit")) setMode("up");
    // the new-password page sends people back here when their link has expired
    if (q.get("sifre")) setMode("reset");
    setNext(safeNext(q.get("next")));
  }, []);
  const invited = next.startsWith("/panel/davet/");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "in") await signIn(email.trim(), password);
      else if (mode === "reset") {
        await requestPasswordReset(email.trim());
        setMsg({
          kind: "ok",
          text: "Bu adrese bağlı bir hesap varsa birkaç dakika içinde bir bağlantı gelecek. Gelen kutunuza ve gereksiz klasörüne bakın.",
        });
      } else {
        const r = await signUp(email.trim(), password, next);
        if (r.needsConfirmation)
          setMsg({
            kind: "ok",
            text: "Hesabınız açıldı. E-postanıza gelen onay bağlantısına dokunun, sonra giriş yapın.",
          });
      }
    } catch (err) {
      setMsg({ kind: "err", text: errText((err as Error).message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pn-auth">
      <p className="pn-eyebrow" lang="en">Garnish Venue</p>
      <h1>{mode === "in" ? "Barınıza hoş geldiniz." : mode === "up" ? "Barınız için hesap açın." : "Şifrenizi yenileyin."}</h1>
      <p className="pn-sub">
        {mode === "reset"
          ? "Hesabınızın e-posta adresini yazın; yeni şifre için bir bağlantı gönderelim."
          : invited
            ? "Daveti kabul etmek için davet edilen adresle devam edin."
            : "Menünüzü, fiyatlarınızı ve masalarınızı buradan yönetirsiniz."}
      </p>
      {mode !== "reset" && (
        <div className="pn-seg" role="tablist">
          <button role="tab" aria-selected={mode === "in"} className={mode === "in" ? "on" : ""} onClick={() => setMode("in")}>
            Giriş
          </button>
          <button role="tab" aria-selected={mode === "up"} className={mode === "up" ? "on" : ""} onClick={() => setMode("up")}>
            Hesap aç
          </button>
        </div>
      )}
      <form onSubmit={submit} className="pn-form">
        <label className="pn-field">
          <span>E-posta</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== "reset" && (
          <label className="pn-field">
            <span>Şifre</span>
            <input
              className="input"
              type="password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        {msg && <p className={`pn-msg ${msg.kind}`}>{msg.text}</p>}
        <button className="btn pn-wide" disabled={busy}>
          {busy ? "Bekleyin…" : mode === "in" ? "Giriş yap" : mode === "up" ? "Hesap aç" : "Bağlantıyı gönder"}
        </button>
      </form>
      {mode === "in" && (
        <button className="pn-link pn-forgot" onClick={() => (setMode("reset"), setMsg(null))}>
          Şifremi unuttum
        </button>
      )}
      {mode === "reset" && (
        <button className="pn-link pn-forgot" onClick={() => (setMode("in"), setMsg(null))}>
          ← Girişe dön
        </button>
      )}
    </div>
  );
}
