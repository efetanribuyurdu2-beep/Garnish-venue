import type { WorldDef } from "../types";
import { kit } from "./kit";

/** alchemist: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const alchemist: WorldDef = {
  world: {
    id: "alchemist",
    name: { tr: "Alchemist", en: "Alchemist" },
    tagline: { tr: "İksirler, bitter'lar, tentürler ve eski el yazmaları.", en: "Elixirs, bitters, tinctures and old manuscripts." },
    intro: {
      tr: "Kokteylin atası eczacının şişesidir. Bu laboratuvarda otlar, kökler ve gizli formüller var.",
      en: "The cocktail's ancestor is the apothecary's bottle. This laboratory holds herbs, roots and secret formulas.",
    },
    collection: { tr: "İksirler", en: "Elixirs" },
    bar: { tr: "The Apothecary", en: "The Apothecary" },
    greeting: { tr: "Laboratuvara hoş geldin. Her şişe bir element; formülünü yaz.", en: "Welcome to the laboratory. Every bottle is an element; write your formula." },
    swatch: ["#14110c", "#b8863b", "#4f7d5c"],
  },
  fonts: ["Grenze Gotisch"],
  display: "Grenze Gotisch",
  kit,
};
