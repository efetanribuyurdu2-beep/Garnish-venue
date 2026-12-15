import type { WorldDef } from "../types";
import { kit } from "./kit";

/** cosmos: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const cosmos: WorldDef = {
  world: {
    id: "cosmos",
    name: { tr: "Cosmos", en: "Cosmos" },
    tagline: { tr: "Nebulalar, yıldız haritaları, renk değiştiren iksirler.", en: "Nebulae, star charts, colour-shifting potions." },
    intro: {
      tr: "Yer çekimi burada biraz daha hafif. Kokteyl aileleri gezegen, tarifler takımyıldız.",
      en: "Gravity is a little lighter here. Cocktail families are planets, recipes are constellations.",
    },
    collection: { tr: "Takımyıldızlar", en: "Constellations" },
    bar: { tr: "Orbital Lounge", en: "Orbital Lounge" },
    greeting: { tr: "Yörüngeye hoş geldin. Şişeler yer çekimsiz; dikkatli dök.", en: "Welcome to orbit. The bottles are weightless; pour with care." },
    swatch: ["#05060f", "#9b7bff", "#ff7ac8"],
  },
  fonts: ["Syncopate", "Exo 2"],
  display: "Syncopate",
  kit,
};
