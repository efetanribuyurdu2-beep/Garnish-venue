import { COCKTAILS, GARNISHES } from "@/core/data/cocktails";
import { AR } from "@/data/i18n/ar";
import { DE } from "@/data/i18n/de";
import { ES } from "@/data/i18n/es";
import { FR } from "@/data/i18n/fr";
import { RU } from "@/data/i18n/ru";
import { INGREDIENTS } from "@/core/data/ingredients";
import { registerLibrary } from "./i18n";
import type { MoreLang } from "@/core/types";

/**
 * Registers the Garnish library's Russian, German, Arabic, French and Spanish
 * with `pick` (i18n.ts). Import it for its effect from server code only
 * (venuePage, the printed pages): the tables are ~350 KB and stay on the server.
 * A text made of library names joined by " · " (a cocktail's ingredient line)
 * is translated part by part when every part is known or a name kept in every language.
 */
export const TABLES: Record<MoreLang, Record<string, string>> = { ru: RU, de: DE, ar: AR, fr: FR, es: ES };

/** names that read the same in every language (Campari, Bourbon, Negroni): kept as they are inside a joined line */
const SAME = new Set(
  [...INGREDIENTS.map((i) => i.name), ...COCKTAILS.map((c) => c.name), ...Object.values(GARNISHES)].filter((n) => n.tr === n.en).map((n) => n.en),
);

/** a library name that reads the same in every language (Negroni, Campari): nothing to translate */
export const sameEverywhere = (en: string) => SAME.has(en.trim());

export function libraryText(en: string, lang: MoreLang): string | undefined {
  const table = TABLES[lang];
  const whole = table[en.trim()];
  if (whole) return whole;
  const parts = en.split(" · ");
  if (parts.length < 2) return undefined;
  const out = parts.map((p) => table[p.trim()] ?? (SAME.has(p.trim()) ? p.trim() : undefined));
  return out.every(Boolean) ? out.join(" · ") : undefined;
}

registerLibrary(libraryText);
