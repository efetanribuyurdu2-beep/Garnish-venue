import type { WorldDef } from "../types";
import { kit } from "./kit";

/** maison: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const maison: WorldDef = {
  world: {
    id: "maison",
    name: { tr: "Maison", en: "Maison" },
    tagline: { tr: "Klasik lüks. Art Deco, kristal ve altın.", en: "Classic luxury. Art Deco, crystal and gold." },
    intro: {
      tr: "Büyük otel barlarının sessiz ihtişamına hoş geldiniz. Burada her kokteyl bir efsane, her bardak bir hikâye.",
      en: "Welcome to the quiet grandeur of the great hotel bars. Here every cocktail is a legend, every glass a story.",
    },
    collection: { tr: "Bar Efsaneleri", en: "Legends of the Bar" },
    bar: { tr: "Le Grand Bar", en: "Le Grand Bar" },
    greeting: { tr: "İyi akşamlar. Mermer tezgâh sizin; hangi şişeyle başlayalım?", en: "Good evening. The marble is yours; which bottle shall we begin with?" },
    swatch: ["#0b0b0b", "#c9a961", "#efe6d2"],
  },
  fonts: ["Bodoni Moda"],
  display: "Bodoni Moda",
  kit,
};
