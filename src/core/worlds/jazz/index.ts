import type { WorldDef } from "../types";
import { kit } from "./kit";

/** jazz: who the world is (its name, bar and host), its type faces and its drawn motifs. Its rules are in world.css. */
export const jazz: WorldDef = {
  world: {
    id: "jazz",
    name: { tr: "Jazz Bar", en: "Jazz Bar" },
    tagline: { tr: "1920'ler, speakeasy, saksafon ve şampanya.", en: "The 1920s, speakeasies, saxophones and champagne." },
    intro: {
      tr: "Kapı aralandı, parola doğruydu. İçki Yasağı'nın gizli barlarında caz çalıyor, bardaklar kristal.",
      en: "The door creaks open, the password was right. Jazz plays in the hidden bars of Prohibition, the glasses are crystal.",
    },
    collection: { tr: "Yasak Dönem", en: "The Prohibition Era" },
    bar: { tr: "The Blind Tiger", en: "The Blind Tiger" },
    greeting: { tr: "Parola doğruydu, dostum. Sesini alçak tut ve ne içeceğini söyle.", en: "Password checks out, pal. Keep it down and name your poison." },
    swatch: ["#0d0d0d", "#d9b25f", "#1f6f63"],
    password: {
      answer: "BEES KNEES",
      said: "Bee's Knees",
      hint: {
        tr: "İpucu: 1920'lerin argosunda \"harika\" demekti. Arıların dizleri…",
        en: "Hint: in 1920s slang it meant \"excellent\". The knees of a bee…",
      },
    },
  },
  fonts: ["Limelight", "Poiret One", "Josefin Sans"],
  display: "Limelight",
  kit,
};
