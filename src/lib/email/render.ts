/**
 * Email, pure: a world-dressed letter as HTML that mail clients render (tables, inline styles, no images, no
 * SVG: Gmail drops both), and its plain-text twin. Used by the bar invitation (sent by our server through
 * Resend) and by the Supabase Auth templates (written to supabase/templates by scripts/email-templates.mjs,
 * where links carry Go placeholders such as {{ .TokenHash }}).
 */
import { fontsHref } from "@/lib/fonts";
import type { WorldId } from "@/core/types";

export interface Paper {
  bg: string; // the page around the letter
  card: string; // the letter
  ink: string;
  muted: string;
  accent: string; // rules, wordmark, the button
  onAccent: string; // the button's text
  rule: string;
  display: string; // a font stack in single quotes (it sits inside style="…"); the display face loads where the client allows (Apple Mail, iOS)
  body: string;
  caps?: boolean; // a caps-only display face: the title is set in the body face, the bar's name in the display face
}

const BODY = `Jost, 'Helvetica Neue', Helvetica, Arial, sans-serif`;
const SERIF = `Georgia, 'Times New Roman', serif`;

/** each world's letter paper, from its tokens in garnish.css (Anatolia keeps its gold thread, not the turquoise) */
export const PAPER: Record<WorldId, Paper> = {
  maison: { bg: "#0b0b0b", card: "#151413", ink: "#efe6d2", muted: "#a69d8a", accent: "#c9a961", onAccent: "#0b0b0b", rule: "#3d3527", display: `'Bodoni Moda', ${SERIF}`, body: BODY },
  anatolia: { bg: "#0a1c36", card: "#0f2849", ink: "#f5ecd9", muted: "#a9b9cf", accent: "#d4a94a", onAccent: "#0a1c36", rule: "#3a4a52", display: `'Aref Ruqaa', ${SERIF}`, body: BODY },
  cosmos: { bg: "#05060f", card: "#11122b", ink: "#e8ecff", muted: "#9aa3d6", accent: "#9b7bff", onAccent: "#05060f", rule: "#2e2b5c", display: `Syncopate, ${BODY}`, body: `'Exo 2', ${BODY}`, caps: true },
  jazz: { bg: "#0b0a08", card: "#17140f", ink: "#f3e7c9", muted: "#b5a581", accent: "#d9b25f", onAccent: "#0b0a08", rule: "#3e3423", display: `Limelight, ${SERIF}`, body: `'Josefin Sans', ${BODY}` },
  sakura: { bg: "#170f13", card: "#22171c", ink: "#f7eef0", muted: "#c3aab3", accent: "#f2a7bb", onAccent: "#170f13", rule: "#4a3038", display: `'Zen Antique', ${SERIF}`, body: `'Zen Kaku Gothic New', ${BODY}` },
  alchemist: { bg: "#12100b", card: "#1d1912", ink: "#e6d9bd", muted: "#a8987a", accent: "#c39245", onAccent: "#12100b", rule: "#3f3220", display: `'Grenze Gotisch', ${SERIF}`, body: `'Cormorant Garamond', ${SERIF}` },
  tiki: { bg: "#0b1912", card: "#11251b", ink: "#f4ead2", muted: "#b8b394", accent: "#f0a04b", onAccent: "#0b1912", rule: "#3b3a25", display: `Kavoon, ${SERIF}`, body: `Karla, ${BODY}` },
  boreal: { bg: "#07121f", card: "#0d1d2e", ink: "#e8f1f6", muted: "#9db3c4", accent: "#7fe3c4", onAccent: "#07121f", rule: "#2a3e52", display: `'Ruslan Display', ${SERIF}`, body: `Forum, ${SERIF}`, caps: true },
  riviera: { bg: "#17110d", card: "#221914", ink: "#f4ead6", muted: "#c2ad8e", accent: "#e3b341", onAccent: "#17110d", rule: "#47381f", display: `Aboreto, ${SERIF}`, body: `Lora, ${SERIF}`, caps: true },
};
/** Maison noir is also the panel's own paper: account emails wear it */
export const PANEL_PAPER = PAPER.maison;

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** text into HTML */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);
/** a link into an attribute: only http(s) and Supabase's {{ … }} placeholders get through */
export const safeHref = (u: string) => (/^(https?:\/\/|\{\{ ?\.SiteURL ?\}\})/.test(u) ? esc(u) : "#");

export interface Letter {
  world?: WorldId; // omitted: the panel's paper
  preheader: string; // the line a mail list shows after the subject
  kicker: string; // small caps over the title
  over?: string; // a large name over the title (the bar's), in the display face
  overLang?: string; // its language, for Turkish capitals (KALECİK)
  title: string;
  paragraphs: string[]; // plain text, escaped here
  button: { label: string; href: string };
  note?: string; // under the button, small
  foot: string; // why they got it
}

/** the letter as HTML */
export function renderHtml(l: Letter) {
  const p = l.world ? PAPER[l.world] : PANEL_PAPER;
  const href = safeHref(l.button.href);
  const titleFont = p.caps ? p.body : p.display;
  const fonts = fontsHref(l.world ? [l.world] : ["maison"]);
  const para = (t: string) => `<p style="margin:0 0 16px;font-family:${p.body};font-size:16px;line-height:1.65;color:${p.ink};">${esc(t)}</p>`;
  return `<!DOCTYPE html>
<html lang="tr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(l.title)}</title>
<link href="${esc(fonts)}" rel="stylesheet">
<style>
  body { margin: 0; padding: 0; background: ${p.bg}; }
  a { color: ${p.accent}; }
  @media (max-width: 600px) { .g-pad { padding-left: 24px !important; padding-right: 24px !important; } .g-title { font-size: 26px !important; } }
</style>
</head>
<body style="margin:0;padding:0;background:${p.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${p.bg};">${esc(l.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${p.bg};">
<tr><td align="center" style="padding:40px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td align="center" style="padding:0 0 22px;font-family:'Cormorant Garamond', ${SERIF};font-size:13px;letter-spacing:0.42em;color:${p.accent};">GARNISH</td></tr>
<tr><td style="background:${p.card};border:1px solid ${p.rule};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td style="height:3px;line-height:3px;font-size:0;background:${p.accent};">&nbsp;</td></tr>
<tr><td class="g-pad" style="padding:44px 48px 40px;">
<p style="margin:0 0 18px;font-family:${p.body};font-size:11px;letter-spacing:0.32em;text-transform:uppercase;color:${p.accent};">${esc(l.kicker)}</p>
${l.over ? `<p lang="${esc(l.overLang ?? "tr")}" style="margin:0 0 10px;font-family:${p.display};font-size:22px;line-height:1.25;color:${p.accent};">${esc(l.over)}</p>` : ""}
<h1 class="g-title" style="margin:0 0 24px;font-family:${titleFont};font-weight:400;font-style:${p.caps ? "normal" : "italic"};font-size:30px;line-height:1.2;color:${p.ink};">${esc(l.title)}</h1>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 26px;"><tr>
<td style="width:44px;vertical-align:middle;"><div style="height:1px;line-height:1px;font-size:0;background:${p.accent};">&nbsp;</div></td>
<td style="padding:0 10px;font-family:${SERIF};font-size:12px;line-height:12px;color:${p.accent};">&#10022;</td>
<td style="width:44px;vertical-align:middle;"><div style="height:1px;line-height:1px;font-size:0;background:${p.accent};">&nbsp;</div></td>
</tr></table>
${l.paragraphs.map(para).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0 26px;"><tr>
<td style="background:${p.accent};border:1px solid ${p.accent};">
<a href="${href}" style="display:inline-block;padding:15px 30px;font-family:${p.body};font-size:13px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;text-decoration:none;color:${p.onAccent};">${esc(l.button.label)}</a>
</td></tr></table>
${l.note ? `<p style="margin:0 0 18px;font-family:${p.body};font-size:13px;line-height:1.6;color:${p.muted};">${esc(l.note)}</p>` : ""}
<p style="margin:0;font-family:${p.body};font-size:12px;line-height:1.6;color:${p.muted};">Düğme açılmazsa bu adresi tarayıcınıza yapıştırın:<br><a href="${href}" style="color:${p.accent};word-break:break-all;">${href}</a></p>
</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:22px 24px 0;font-family:${p.body};font-size:12px;line-height:1.6;color:${p.muted};">${esc(l.foot)}<br>Garnish Venue · bar paneli</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

/** the same letter as plain text (mail clients that do not show HTML, and spam filters, read it) */
export function renderText(l: Letter) {
  return [
    "GARNISH",
    "",
    l.over ? `${l.over}` : null,
    l.title,
    "",
    ...l.paragraphs.flatMap((t) => [t, ""]),
    `${l.button.label}: ${l.button.href}`,
    "",
    l.note ?? null,
    l.note ? "" : null,
    "—",
    l.foot,
    "Garnish Venue · bar paneli",
  ]
    .filter((x) => x !== null)
    .join("\n");
}
