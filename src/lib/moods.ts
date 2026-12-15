/**
 * "Suggest a drink": six moods as points in Garnish's taste space
 * (sweet, sour, bitter, strong, fresh, aromatic; 0–5), and a match score
 * between a mood and a drink's computed profile. Pure, runs in the browser.
 */
import type { L } from "@/core/types";

export const AXES = ["sweet", "sour", "bitter", "strong", "fresh", "aromatic"] as const;

export interface Mood {
  id: string;
  name: L;
  hint: L;
  target: number[]; // AXES order
  weight: number[]; // what matters most for this mood
}

export const MOODS: Mood[] = [
  { id: "fresh", name: { tr: "Ferah ve hafif", en: "Fresh and light", ru: "Свежее и лёгкое", de: "Frisch und leicht", ar: "منعش وخفيف", fr: "Frais et léger", es: "Fresco y ligero" }, hint: { tr: "Uzun, serin, yaz akşamı", en: "Long, cool, a summer evening", ru: "Длинное, прохладное, летний вечер", de: "Lang, kühl, ein Sommerabend", ar: "طويل وبارد، أمسية صيفية", fr: "Long, frais, un soir d'été", es: "Largo, frío, una tarde de verano" }, target: [2, 2.5, 0.5, 1, 4.5, 2], weight: [1, 1, 1, 1.6, 2, 0.8] },
  { id: "sour", name: { tr: "Ekşi ve canlı", en: "Sour and bright", ru: "Кислое и яркое", de: "Sauer und spritzig", ar: "حامض ومُشرق", fr: "Acidulé et vif", es: "Ácido y vivo" }, hint: { tr: "Narenciye, köpük, enerji", en: "Citrus, foam, energy", ru: "Цитрус, пена, энергия", de: "Zitrus, Schaum, Energie", ar: "حمضيات ورغوة وطاقة", fr: "Agrumes, mousse, énergie", es: "Cítricos, espuma, energía" }, target: [2.5, 4.5, 0.5, 2, 3, 1.5], weight: [1, 2, 1, 1, 1, 0.8] },
  { id: "strong", name: { tr: "Sert ve derin", en: "Strong and deep", ru: "Крепкое и глубокое", de: "Kräftig und tief", ar: "قوي وعميق", fr: "Fort et profond", es: "Fuerte y profundo" }, hint: { tr: "Karıştırılmış, yavaş içilen", en: "Stirred, to sip slowly", ru: "Смешанное, для неспешного вечера", de: "Gerührt, zum langsamen Genießen", ar: "ممزوج بالتقليب، يُرتشف ببطء", fr: "Remué, à siroter lentement", es: "Removido, para beber despacio" }, target: [1.5, 0.5, 2.5, 4.5, 0.5, 3], weight: [1, 1.2, 1, 2, 1, 1] },
  { id: "sweet", name: { tr: "Tatlı ve kadifemsi", en: "Sweet and velvety", ru: "Сладкое и бархатное", de: "Süß und samtig", ar: "حلو ومخملي", fr: "Sucré et velouté", es: "Dulce y aterciopelado" }, hint: { tr: "Yumuşak, kremsi, tatlı yerine", en: "Smooth, creamy, instead of dessert", ru: "Мягкое, сливочное, вместо десерта", de: "Sanft, cremig, statt Dessert", ar: "ناعم وكريمي، بدلًا من الحلوى", fr: "Doux, crémeux, en guise de dessert", es: "Suave, cremoso, en lugar del postre" }, target: [4.5, 1, 0.5, 2, 1, 2.5], weight: [2, 1, 1.2, 1, 1, 1] },
  { id: "bitter", name: { tr: "Acı ve iştah açıcı", en: "Bitter and appetising", ru: "Горькое, для аппетита", de: "Bitter und appetitanregend", ar: "مُرّ وفاتح للشهية", fr: "Amer et apéritif", es: "Amargo y aperitivo" }, hint: { tr: "Aperitivo, yemekten önce", en: "Aperitivo, before dinner", ru: "Аперитив, перед ужином", de: "Aperitivo, vor dem Essen", ar: "أبيريتيفو، قبل العشاء", fr: "Apéritif, avant le dîner", es: "Aperitivo, antes de cenar" }, target: [2, 1, 4.5, 2.5, 1.5, 3], weight: [1, 1, 2, 1, 1, 1] },
  { id: "aromatic", name: { tr: "Aromatik ve çiçeksi", en: "Aromatic and floral", ru: "Ароматное и цветочное", de: "Aromatisch und blumig", ar: "عطري وزهري", fr: "Aromatique et floral", es: "Aromático y floral" }, hint: { tr: "Bitkiler, çiçekler, baharat", en: "Herbs, flowers, spice", ru: "Травы, цветы, специи", de: "Kräuter, Blüten, Gewürze", ar: "أعشاب وزهور وتوابل", fr: "Herbes, fleurs, épices", es: "Hierbas, flores, especias" }, target: [2.5, 2, 1, 2, 3, 4.5], weight: [1, 1, 1, 1, 1, 2] },
];

/** 0..100: how well a drink's profile fits the mood */
export function match(profile: number[], mood: Mood): number {
  let d = 0;
  let w = 0;
  AXES.forEach((_, i) => {
    d += mood.weight[i] * (profile[i] - mood.target[i]) ** 2;
    w += mood.weight[i] * 25;
  });
  return Math.round(100 * (1 - Math.sqrt(d / w)));
}
