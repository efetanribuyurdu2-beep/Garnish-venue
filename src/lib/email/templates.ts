/**
 * The letters Garnish Venue sends. Account emails (Supabase Auth: confirm, password, new address, sign-in
 * link) are Turkish, on the panel's Maison noir paper; their links go to /panel/dogrula with Supabase's
 * token hash, which works on any device (a PKCE code only works in the browser that asked). The bar
 * invitation wears the bar's own world.
 */
import type { WorldId } from "@/core/types";
import { ROLE_HINT, ROLE_LABEL } from "@/lib/panel/labels";
import { renderHtml, renderText, type Letter } from "./render";

export type AuthKind = "confirmation" | "recovery" | "email_change" | "magic_link";

/** where an account email's link lands: our page checks the token hash and goes on to `next` */
const verify = (type: string, next: string) => `{{ .SiteURL }}/panel/dogrula?token_hash={{ .TokenHash }}&type=${type}&next=${next}`;

const AUTH: Record<AuthKind, { subject: string; letter: Letter }> = {
  confirmation: {
    subject: "Garnish Venue · E-posta adresinizi onaylayın",
    letter: {
      preheader: "Bir dokunuşla adresinizi onaylayın, sonra menünüzü kurmaya başlayın.",
      kicker: "Hesabınız",
      title: "Hoş geldiniz.",
      paragraphs: ["Garnish Venue'da bu adresle bir bar hesabı açıldı. Adresinizi onaylayın; ardından menünüzü, fiyatlarınızı ve ekibinizi panelden yönetebilirsiniz."],
      // RedirectTo: where sign-up asked to land (an invitation, say); our page keeps it only on this site
      button: { label: "Adresimi onayla", href: verify("email", "{{ .RedirectTo }}") },
      note: "Bağlantı bir saat geçerlidir ve bir kez kullanılır.",
      foot: "Bu hesabı siz açmadıysanız bu e-postayı yok sayabilirsiniz.",
    },
  },
  recovery: {
    subject: "Garnish Venue · Şifrenizi yenileyin",
    letter: {
      preheader: "Yeni bir şifre belirlemek için bağlantınız.",
      kicker: "Şifre",
      title: "Yeni bir şifre belirleyin.",
      paragraphs: ["Bu adresin Garnish Venue hesabı için şifre yenileme istendi. Aşağıdaki düğmeyle yeni şifrenizi belirleyin."],
      button: { label: "Yeni şifre belirle", href: verify("recovery", "/panel/sifre") },
      note: "Bağlantı bir saat geçerlidir ve bir kez kullanılır.",
      foot: "Bu isteği siz yapmadıysanız e-postayı yok sayın: şifreniz değişmez.",
    },
  },
  email_change: {
    subject: "Garnish Venue · Yeni adresinizi onaylayın",
    letter: {
      preheader: "Hesabınızın e-posta adresi değişiyor.",
      kicker: "E-posta adresi",
      title: "Yeni adresinizi onaylayın.",
      paragraphs: ["Garnish Venue hesabınızın adresi {{ .Email }} yerine {{ .NewEmail }} olacak. Değişikliği onaylamak için düğmeye dokunun."],
      button: { label: "Yeni adresi onayla", href: verify("email_change", "/panel") },
      note: "Bağlantı bir saat geçerlidir ve bir kez kullanılır.",
      foot: "Bu değişikliği siz istemediyseniz bu e-postayı yok sayın ve şifrenizi değiştirin.",
    },
  },
  magic_link: {
    subject: "Garnish Venue · Giriş bağlantınız",
    letter: {
      preheader: "Şifresiz giriş için bağlantınız.",
      kicker: "Giriş",
      title: "Panelinize girin.",
      paragraphs: ["Garnish Venue paneline şifresiz girmek için düğmeye dokunun."],
      button: { label: "Panele gir", href: verify("email", "/panel") },
      note: "Bağlantı bir saat geçerlidir ve bir kez kullanılır.",
      foot: "Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.",
    },
  },
};

/** an account email for Supabase Auth: subject and HTML with its Go placeholders */
export function authEmail(kind: AuthKind) {
  const a = AUTH[kind];
  return { subject: a.subject, html: renderHtml(a.letter) };
}
export const AUTH_KINDS = Object.keys(AUTH) as AuthKind[];

export interface InviteInput {
  venue: string;
  venueLang?: string; // brandLang(venue name), for its capitals
  world: WorldId;
  role: "manager" | "staff";
  email: string;
  link: string;
  expires: Date;
  from?: string; // the owner who invited, as an address
}

const day = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

/** the bar invitation, in the bar's world */
export function inviteEmail(i: InviteInput) {
  const role = ROLE_LABEL[i.role].toLocaleLowerCase("tr-TR");
  const letter: Letter = {
    world: i.world,
    preheader: `${i.venue} panelinde ${role} olarak çalışmaya davet edildiniz.`,
    kicker: "Ekibe davet",
    over: i.venue,
    overLang: i.venueLang,
    title: "Ekibimize katılın.",
    paragraphs: [
      `${i.from ? `${i.from}, sizi` : "Sizi"} ${i.venue} için Garnish Venue panelinde ${role} olarak çalışmaya davet etti.`,
      `${ROLE_LABEL[i.role]} olarak: ${ROLE_HINT[i.role]}`,
    ],
    button: { label: "Daveti aç", href: i.link },
    note: `Davet ${day(i.expires)} tarihine kadar geçerlidir ve yalnızca ${i.email} adresiyle kabul edilebilir.`,
    foot: "Bu daveti beklemiyorsanız e-postayı yok sayabilirsiniz; hesabınız açılmaz.",
  };
  return { subject: `${i.venue} · Ekibe davet`, html: renderHtml(letter), text: renderText(letter) };
}
