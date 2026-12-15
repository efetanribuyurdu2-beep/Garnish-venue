import type { MenuLang, WorldId } from "@/core/types";

/**
 * Google Fonts, per world. One stylesheet with all nine worlds' families was
 * 177 KB (the Japanese families alone bring hundreds of unicode-range blocks)
 * and held the first paint of every page. A guest page loads only its world's
 * families (plus the brand and body faces every page uses); the site, the panel
 * and the print pages, which show all worlds, load them all.
 * Every display font carries latin-ext (ğ ş ı İ).
 */
const FAMILIES: Record<string, string> = {
  "Cormorant Garamond": "ital,wght@0,400;0,500;0,600;1,400",
  Jost: "wght@300;400;500",
  "Bodoni Moda": "ital,wght@0,400;0,500;0,600;1,400",
  "Aref Ruqaa": "wght@400;700",
  Syncopate: "wght@400;700",
  "Exo 2": "wght@300;400;600",
  Limelight: "",
  "Poiret One": "",
  Forum: "",
  "Josefin Sans": "wght@300;400;600",
  "Zen Antique": "",
  "Shippori Mincho": "wght@400;600",
  "Zen Kaku Gothic New": "wght@300;400;500",
  "Grenze Gotisch": "wght@400;500;600",
  Kavoon: "",
  Karla: "wght@300;400;600",
  "Ruslan Display": "",
  Aboreto: "",
  Lora: "ital,wght@0,400;0,500;1,400",
  // partners for Cyrillic and Arabic, where a world's own face has no such letters (SCRIPT below)
  "Playfair Display": "ital,wght@0,400;0,600;1,400",
  "Russo One": "",
  Lobster: "",
  "Reem Kufi": "wght@400;600",
  Amiri: "ital,wght@0,400;0,700;1,400",
  Lalezar: "",
  "Noto Naskh Arabic": "wght@400;600",
};

/** the brand wordmark and the default body face: on every page */
const BASE = ["Cormorant Garamond", "Jost"];

/** the families each world names: garnish.css `[data-world]` tokens and `.wmenu-<world>` rules, backdrops.css (Sakura's tategaki) */
const WORLD: Record<WorldId, string[]> = {
  maison: ["Bodoni Moda"],
  anatolia: ["Aref Ruqaa"],
  cosmos: ["Syncopate", "Exo 2", "Karla", "Poiret One"],
  jazz: ["Limelight", "Poiret One", "Josefin Sans", "Karla"],
  sakura: ["Zen Antique", "Zen Kaku Gothic New", "Shippori Mincho"],
  alchemist: ["Grenze Gotisch"],
  tiki: ["Kavoon", "Karla"],
  boreal: ["Ruslan Display", "Forum", "Exo 2", "Karla", "Lora", "Poiret One"],
  riviera: ["Aboreto", "Lora", "Exo 2", "Karla", "Poiret One"],
};

/**
 * Russian and Arabic guest menus: a partner face per world for the letters the world's own face
 * lacks (Bodoni Moda, Limelight, Kavoon, Aboreto… are Latin only). The browser takes each letter
 * from the first face that has it, so Latin names keep the world's face. The stacks are in
 * globals.css ("MORE LANGUAGES"); keep the two in step.
 */
const SCRIPT: Partial<Record<MenuLang, Record<WorldId, string[]>>> = {
  ru: {
    maison: ["Playfair Display"],
    anatolia: ["Cormorant Garamond"],
    cosmos: ["Russo One"],
    jazz: [],
    sakura: [],
    alchemist: ["Ruslan Display"],
    tiki: ["Lobster"],
    boreal: [],
    riviera: ["Forum"],
  },
  ar: {
    maison: ["Reem Kufi", "Noto Naskh Arabic"],
    anatolia: ["Noto Naskh Arabic"],
    cosmos: ["Reem Kufi", "Noto Naskh Arabic"],
    jazz: ["Reem Kufi", "Noto Naskh Arabic"],
    sakura: ["Amiri", "Noto Naskh Arabic"],
    alchemist: ["Noto Naskh Arabic"],
    tiki: ["Lalezar", "Noto Naskh Arabic"],
    boreal: ["Reem Kufi", "Noto Naskh Arabic"],
    riviera: ["Amiri", "Noto Naskh Arabic"],
  },
};

/** the stylesheet address for these worlds' families (and the partners a language needs), or for every family when none are given */
export function fontsHref(worlds?: WorldId[], lang?: MenuLang) {
  const script = lang ? SCRIPT[lang] : undefined;
  const names = worlds ? [...new Set([...BASE, ...worlds.flatMap((w) => [...WORLD[w], ...(script?.[w] ?? [])])])] : Object.keys(FAMILIES);
  const q = names.map((n) => `family=${n.replace(/ /g, "+")}${FAMILIES[n] ? `:${FAMILIES[n]}` : ""}`).join("&");
  return `https://fonts.googleapis.com/css2?${q}&display=swap`;
}
