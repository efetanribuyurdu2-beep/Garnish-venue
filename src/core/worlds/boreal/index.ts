import type { WorldDef } from "../types";
import { kit } from "./kit";

/** boreal: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const boreal: WorldDef = {
  world: {
    id: "boreal",
    name: { tr: "Boreal", en: "Boreal" },
    tagline: { tr: "Kuzey ışıkları, buz kristalleri ve huş ormanı.", en: "Northern lights, ice crystals and birch forest." },
    intro: {
      tr: "Kuzeyin sessizliğinde, karın üstünde yeşil bir ışık dans ediyor. Huş ağacından kupalar, buzdan bardaklar; İskandinav sadeliği ile Rus ihtişamı aynı sofrada.",
      en: "In the silence of the north, a green light dances over the snow. Cups of birch, glasses of ice; Scandinavian restraint and Russian grandeur at the same table.",
    },
    collection: { tr: "Kutup Gecesi", en: "Polar Night" },
    bar: { tr: "Aurora Hall", en: "Aurora Hall" },
    greeting: { tr: "Kapıyı çabuk kapat, ayaz içeri dolmasın. Soba yanıyor, votka buz gibi; neyle ısınalım?", en: "Shut the door quick, the frost gets in. The stove is lit and the vodka ice-cold; what shall warm you?" },
    swatch: ["#07121f", "#7fe3c4", "#dfeaf2"],
  },
  fonts: ["Ruslan Display", "Forum", "Noto Sans Runic"],
  display: "Ruslan Display",
  kit,
};
