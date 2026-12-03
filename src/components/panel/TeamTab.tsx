"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { usePanelUser } from "@/components/panel/PanelShell";
import {
  inviteLink,
  inviteMember,
  openInvites,
  removeMember,
  revokeInvite,
  setMemberRole,
  team,
  teamError,
  type Invite,
  type Member,
  type Role,
  type Workspace,
} from "@/lib/panel/db";
import { ROLE_HINT, ROLE_LABEL } from "@/lib/panel/labels";

const ROLES: Role[] = ["owner", "manager", "staff"];
const day = (s: string) => new Date(s).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const daysLeft = (s: string) => Math.max(0, Math.ceil((new Date(s).getTime() - Date.now()) / 86_400_000));

/** The message that goes with a link, for WhatsApp and email. */
const invitation = (bar: string, role: Role, email: string, link: string) =>
  `${bar} ekibine ${ROLE_LABEL[role].toLocaleLowerCase("tr")} olarak davet edildiniz. Bağlantıyı açın ve ${email} adresiyle giriş yapın (ya da hesap açın): ${link}`;

/**
 * The bar's team. Everyone with panel access (owners and managers) sees who is on it; owners
 * invite people by a private link (14 days), change roles, take people off and revoke links.
 * The database keeps at least one owner; anyone can leave.
 */
export function TeamTab({ ws, reload }: { ws: Workspace; reload: () => Promise<unknown> }) {
  const me = usePanelUser();
  const router = useRouter();
  const v = ws.venue;
  const isOwner = ws.role === "owner";
  const [members, setMembers] = useState<Member[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"manager" | "staff">("staff");
  const [fresh, setFresh] = useState<{ email: string; role: Role; link: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [copied, setCopied] = useState("");

  const load = useCallback(async () => {
    const [m, i] = await Promise.all([team(v.id), isOwner ? openInvites(v.id) : Promise.resolve([])]);
    setMembers(m);
    setInvites(i);
  }, [v.id, isOwner]);
  useEffect(() => {
    load().catch((e) => setMsg({ kind: "err", text: teamError(e) }));
  }, [load]);

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      if (done) setMsg({ kind: "ok", text: done });
      await load();
    } catch (e) {
      setMsg({ kind: "err", text: teamError(e) });
    } finally {
      setBusy(false);
    }
  };

  const copy = async (link: string) => {
    await navigator.clipboard.writeText(link);
    setCopied(link);
    setTimeout(() => setCopied(""), 1800);
  };

  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = email.trim().toLowerCase();
    act(async () => {
      const token = await inviteMember(v.id, addr, role);
      setFresh({ email: addr, role, link: inviteLink(token) });
      setEmail("");
    });
  };

  const leave = (m: Member) => {
    if (!confirm(`${v.name} ekibinden ayrılmak istiyor musunuz? Bu bara yeniden girmek için yeni bir davet gerekir.`)) return;
    act(async () => {
      await removeMember(v.id, m.userId);
      router.push("/panel");
    });
  };

  if (!members) return msg ? <p className={`pn-msg ${msg.kind}`}>{msg.text}</p> : <div className="pn-loading" aria-busy="true" />;

  return (
    <div>
      <section className="pn-card">
        <p className="pn-eyebrow">Ekip</p>
        <h2>Barın ekibi</h2>
        <ul className="pn-roles">
          {ROLES.map((r) => (
            <li key={r}>
              <strong>{ROLE_LABEL[r]}</strong> {ROLE_HINT[r]}
            </li>
          ))}
        </ul>
        <ul className="pn-team">
          {members.map((m) => {
            const self = m.userId === me?.id;
            return (
              <li key={m.userId} className="pn-member">
                <span className="pn-avatar" aria-hidden>
                  {m.email.slice(0, 1)}
                </span>
                <span className="pn-member-text">
                  <span className="pn-member-mail">
                    {m.email}
                    {self && <span className="pn-you">Siz</span>}
                  </span>
                  <span className="pn-member-meta">
                    {ROLE_LABEL[m.role]} · katılım {day(m.joinedAt)}
                  </span>
                </span>
                <span className="pn-member-tools">
                  {isOwner && !self && (
                    <>
                      <select
                        className="input"
                        aria-label={`${m.email} rolü`}
                        value={m.role}
                        disabled={busy}
                        onChange={(e) => act(() => setMemberRole(v.id, m.userId, e.target.value as Role), `${m.email} artık ${ROLE_LABEL[e.target.value as Role].toLocaleLowerCase("tr")}.`)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                          </option>
                        ))}
                      </select>
                      <button
                        className="pn-link pn-danger"
                        disabled={busy}
                        onClick={() => confirm(`${m.email} ekipten çıkarılsın mı?`) && act(() => removeMember(v.id, m.userId), `${m.email} ekipten çıkarıldı.`)}
                      >
                        Çıkar
                      </button>
                    </>
                  )}
                  {isOwner && self && m.role === "owner" && members.filter((x) => x.role === "owner").length > 1 && (
                    <button
                      className="pn-link"
                      disabled={busy}
                      onClick={() => act(async () => {
                        await setMemberRole(v.id, m.userId, "manager");
                        await reload();
                      })}
                    >
                      Yöneticiliğe geç
                    </button>
                  )}
                  {self && (
                    <button className="pn-link pn-danger" disabled={busy} onClick={() => leave(m)}>
                      Ayrıl
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {msg && <p className={`pn-msg ${msg.kind}`}>{msg.text}</p>}
      </section>

      {isOwner && (
        <section className="pn-card">
          <p className="pn-eyebrow">Davet</p>
          <h2>Ekibe birini ekleyin</h2>
          <p className="pn-hint">Kişiye özel bir bağlantı oluşur. WhatsApp ya da e-postayla gönderin; o kişi bu adresle hesap açıp ya da giriş yapıp daveti kabul eder. Bağlantı 14 gün geçerlidir.</p>
          <form className="pn-form" onSubmit={invite}>
            <label className="pn-field">
              <span>E-posta</span>
              <input className="input" type="email" required autoComplete="off" placeholder="barmen@ornek.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <fieldset className="pn-field">
              <span>Rol</span>
              <div className="pn-choice">
                {(["staff", "manager"] as const).map((r) => (
                  <label key={r} className={`pn-option ${role === r ? "on" : ""}`}>
                    <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} />
                    <span>
                      <strong>{ROLE_LABEL[r]}</strong>
                      <small>{ROLE_HINT[r]}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <button className="btn" disabled={busy}>
                {busy ? "Bekleyin…" : "Davet bağlantısı oluştur"}
              </button>
            </div>
          </form>

          {fresh && (
            <div className="pn-share" role="status">
              <p className="pn-share-title">
                Bağlantı hazır: <strong>{fresh.email}</strong> · {ROLE_LABEL[fresh.role]}
              </p>
              <code className="pn-url">{fresh.link}</code>
              <div className="pn-row">
                <button className="btn small" onClick={() => copy(fresh.link)}>
                  {copied === fresh.link ? "Kopyalandı" : "Kopyala"}
                </button>
                <a className="btn small ghost" href={`https://wa.me/?text=${encodeURIComponent(invitation(v.name, fresh.role, fresh.email, fresh.link))}`} target="_blank" rel="noreferrer">
                  WhatsApp’ta gönder
                </a>
                <a
                  className="btn small ghost"
                  href={`mailto:${fresh.email}?subject=${encodeURIComponent(`${v.name} · ekip daveti`)}&body=${encodeURIComponent(invitation(v.name, fresh.role, fresh.email, fresh.link))}`}
                >
                  E-postayla gönder
                </a>
              </div>
              <small className="pn-hint">Daveti yalnızca {fresh.email} adresiyle giriş yapan biri kabul edebilir.</small>
            </div>
          )}
        </section>
      )}

      {isOwner && invites.length > 0 && (
        <section className="pn-card">
          <p className="pn-eyebrow">Bekleyenler</p>
          <h2>Açık davetler</h2>
          <ul className="pn-team">
            {invites.map((i) => {
              const left = daysLeft(i.expiresAt);
              return (
                <li key={i.id} className="pn-member">
                  <span className="pn-avatar pn-avatar-open" aria-hidden>
                    {i.email.slice(0, 1)}
                  </span>
                  <span className="pn-member-text">
                    <span className="pn-member-mail">{i.email}</span>
                    <span className="pn-member-meta">
                      {ROLE_LABEL[i.role]} · {left > 0 ? `${left} gün geçerli` : "süresi doldu"}
                    </span>
                  </span>
                  <span className="pn-member-tools">
                    {left > 0 ? (
                      <button className="pn-link" onClick={() => copy(inviteLink(i.token))}>
                        {copied === inviteLink(i.token) ? "Kopyalandı" : "Bağlantıyı kopyala"}
                      </button>
                    ) : (
                      <button
                        className="pn-link"
                        disabled={busy}
                        onClick={() => act(async () => setFresh({ email: i.email, role: i.role, link: inviteLink(await inviteMember(v.id, i.email, i.role as "manager" | "staff")) }), "Yeni bağlantı oluşturuldu.")}
                      >
                        Yenile
                      </button>
                    )}
                    <button className="pn-link pn-danger" disabled={busy} onClick={() => act(() => revokeInvite(i.id), `${i.email} daveti iptal edildi.`)}>
                      İptal et
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
