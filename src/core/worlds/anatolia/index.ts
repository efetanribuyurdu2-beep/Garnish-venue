import type { WorldDef } from "../types";
import { kit } from "./kit";

/** anatolia: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const anatolia: WorldDef = {
  world: {
    id: "anatolia",
    name: { tr: "Anatolia", en: "Anatolia" },
    tagline: { tr: "Çini mavisi, nar kırmızısı, nazar ve lale.", en: "Tile blue, pomegranate red, the evil eye and the tulip." },
    intro: {
      tr: "Binlerce yıllık bir mutfağın meyveleri, baharatları ve ritüelleri bardağa dökülüyor. Nar, sakız, fıstık, gül.",
      en: "The fruits, spices and rituals of a thousand-year-old kitchen, poured into a glass. Pomegranate, mastic, pistachio, rose.",
    },
    collection: { tr: "Anadolu Rezervi", en: "Anatolian Reserve" },
    bar: { tr: "Garnish Meyhanesi", en: "Garnish Meyhane" },
    greeting: { tr: "Hoş geldin, safa geldin! Kilimin üstüne buyur, raftan ne istersen alalım.", en: "Hoş geldin! Have a seat on the kilim; take anything you like from the shelf." },
    swatch: ["#0b1f3a", "#2fb7b0", "#c8323c"],
  },
  fonts: ["Aref Ruqaa", "Noto Sans Old Turkic"],
  display: "Aref Ruqaa",
  kit,
};
