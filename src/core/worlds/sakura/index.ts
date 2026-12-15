import type { WorldDef } from "../types";
import { kit } from "./kit";

/** sakura: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const sakura: WorldDef = {
  world: {
    id: "sakura",
    name: { tr: "Sakura", en: "Sakura" },
    tagline: { tr: "Kiraz çiçekleri, yuzu, matcha ve kusursuz buz.", en: "Cherry blossoms, yuzu, matcha and flawless ice." },
    intro: {
      tr: "Japon barlarında bir kokteyl bir tören gibidir. Buz elde yontulur, her hareket ölçülüdür. Hanami zamanı.",
      en: "In Japanese bars a cocktail is a ceremony. Ice is carved by hand, every motion measured. It is hanami season.",
    },
    collection: { tr: "Hanami Koleksiyonu", en: "Hanami Collection" },
    bar: { tr: "Bar Hanami 花見", en: "Bar Hanami 花見" },
    greeting: { tr: "いらっしゃいませ. Buz az önce elde yontuldu; ölçüleri birlikte seçelim.", en: "Irasshaimase. The ice was just hand-carved; let us choose the measures together." },
    swatch: ["#1a1216", "#f2a7bb", "#c8102e"],
  },
  fonts: ["Zen Antique", "Zen Kaku Gothic New", "Shippori Mincho"],
  display: "Zen Antique",
  kit,
};
