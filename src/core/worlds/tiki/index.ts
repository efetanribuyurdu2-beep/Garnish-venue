import type { WorldDef } from "../types";
import { kit } from "./kit";

/** tiki: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const tiki: WorldDef = {
  world: {
    id: "tiki",
    name: { tr: "Tiki", en: "Tiki" },
    tagline: { tr: "Rom, egzotik meyveler, palmiye ve tropik geceler.", en: "Rum, exotic fruit, palm fronds and tropical nights." },
    intro: {
      tr: "Bambu bar, meşaleler, okyanus sesi. Burada romun on çeşidi var ve hepsi bir arada çok mutlu.",
      en: "A bamboo bar, torches, the sound of the ocean. Here rum comes in ten styles, and they all get along beautifully.",
    },
    collection: { tr: "Lagün Koleksiyonu", en: "Lagoon Collection" },
    bar: { tr: "The Lagoon Hut", en: "The Lagoon Hut" },
    greeting: { tr: "Aloha! Bambu tezgâha geç, meşaleler yanıyor, rom bol.", en: "Aloha! Pull up to the bamboo bar; the torches are lit and the rum is plenty." },
    swatch: ["#0c1a14", "#f0a04b", "#e2574c"],
  },
  fonts: ["Kavoon", "Karla"],
  display: "Kavoon",
  kit,
};
