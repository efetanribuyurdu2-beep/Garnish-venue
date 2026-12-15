import type { WorldDef } from "../types";
import { kit } from "./kit";

/** riviera: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const riviera: WorldDef = {
  world: {
    id: "riviera",
    name: { tr: "Riviera", en: "Riviera" },
    tagline: { tr: "Bağlar, mahzenler, limon ağaçları ve Akdeniz güneşi.", en: "Vineyards, cellars, lemon trees and Mediterranean sun." },
    intro: {
      tr: "Provence'ın lavantası, Toskana'nın bağları, Ege'nin zeytinlikleri. Gün mahzenin serinliğinde başlar, akşam limon ağaçlarının altında bir spritz ile biter.",
      en: "The lavender of Provence, the vineyards of Tuscany, the olive groves of the Aegean. The day begins in the cool of the cellar and ends with a spritz beneath the lemon trees.",
    },
    collection: { tr: "Bağ Bozumu", en: "The Harvest" },
    bar: { tr: "La Cave Riviera", en: "La Cave Riviera" },
    greeting: { tr: "Benvenuti! Mahzen serin, bahçe güneşli. Önce bir spritz mi, yoksa fıçıdan bir şey mi?", en: "Benvenuti! The cellar is cool and the garden sunny. A spritz first, or something from the barrel?" },
    swatch: ["#17110d", "#e3b341", "#7d8f3a"],
  },
  fonts: ["Aboreto", "Lora", "GFS Didot"],
  display: "Aboreto",
  kit,
};
