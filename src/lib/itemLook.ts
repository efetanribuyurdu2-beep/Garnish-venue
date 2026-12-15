/**
 * How a menu line is drawn and what it is, for every kind: a cocktail from its
 * recipe; wine, beer, spirits and the rest from the style the bar picks (the
 * right glass, the right colour); food on a plate.
 */
import type { ItemKind, MenuItem } from "@/domain/types";
import type { Glass, Ice, L, Method } from "@/core/types";

export type Look =
  | { kind: "glass"; glass: Glass; color: string; opaque: boolean; ice: Ice; method: Method; garnish: string }
  | { kind: "plate"; style: string; dish?: string };

export const KIND_LABEL: Record<ItemKind, L> = {
  cocktail: { tr: "Kokteyl", en: "Cocktail", ru: "Коктейль", de: "Cocktail", ar: "كوكتيل", fr: "Cocktail", es: "Cóctel" },
  wine: { tr: "Şarap", en: "Wine", ru: "Вино", de: "Wein", ar: "نبيذ", fr: "Vin", es: "Vino" },
  beer: { tr: "Bira", en: "Beer", ru: "Пиво", de: "Bier", ar: "بيرة", fr: "Bière", es: "Cerveza" },
  spirit: { tr: "Distile içki", en: "Spirit", ru: "Крепкий напиток", de: "Spirituose", ar: "مشروب روحي", fr: "Spiritueux", es: "Destilado" },
  food: { tr: "Yiyecek", en: "Food", ru: "Еда", de: "Speisen", ar: "طعام", fr: "Cuisine", es: "Comida" },
  other: { tr: "Diğer içecek", en: "Other drink", ru: "Другой напиток", de: "Anderes Getränk", ar: "مشروب آخر", fr: "Autre boisson", es: "Otra bebida" },
};

/** styles per kind: label, glass, colour, ice, foam; defaults for strength and serving */
export const STYLES: Record<Exclude<ItemKind, "cocktail">, Record<string, { label: L; glass: Glass; color: string; opaque?: boolean; ice?: Ice; foam?: boolean; abv: number; volume: number }>> = {
  wine: {
    red: { label: { tr: "Kırmızı", en: "Red", ru: "Красное", de: "Rot", ar: "أحمر", fr: "Rouge", es: "Tinto" }, glass: "wine", color: "#5a0c1a", opaque: true, abv: 13.5, volume: 150 },
    white: { label: { tr: "Beyaz", en: "White", ru: "Белое", de: "Weiß", ar: "أبيض", fr: "Blanc", es: "Blanco" }, glass: "wine", color: "#e6d58f", abv: 12.5, volume: 150 },
    rose: { label: { tr: "Roze", en: "Rosé", ru: "Розовое", de: "Rosé", ar: "وردي", fr: "Rosé", es: "Rosado" }, glass: "wine", color: "#f0a3a3", abv: 12.5, volume: 150 },
    sparkling: { label: { tr: "Köpüklü", en: "Sparkling", ru: "Игристое", de: "Schaumwein", ar: "فوّار", fr: "Pétillant", es: "Espumoso" }, glass: "flute", color: "#ecdc9e", abv: 12, volume: 125 },
    orange: { label: { tr: "Turuncu", en: "Orange", ru: "Оранжевое", de: "Orange", ar: "برتقالي", fr: "Orange", es: "Naranja" }, glass: "wine", color: "#d98b3a", abv: 12.5, volume: 150 },
    sweet: { label: { tr: "Tatlı / tatlı şarap", en: "Dessert wine", ru: "Десертное вино", de: "Dessertwein", ar: "نبيذ حلو", fr: "Vin de dessert", es: "Vino dulce" }, glass: "nicknora", color: "#b5651d", abv: 15, volume: 75 },
  },
  beer: {
    lager: { label: { tr: "Lager", en: "Lager", ru: "Лагер", de: "Lager", ar: "لاغر", fr: "Lager", es: "Lager" }, glass: "highball", color: "#e6a92d", foam: true, abv: 5, volume: 330 },
    wheat: { label: { tr: "Buğday", en: "Wheat", ru: "Пшеничное", de: "Weizen", ar: "قمح", fr: "Blanche", es: "Trigo" }, glass: "highball", color: "#f0c35a", opaque: true, foam: true, abv: 5.2, volume: 500 },
    ale: { label: { tr: "Ale / IPA", en: "Ale / IPA", ru: "Эль / IPA", de: "Ale / IPA", ar: "إيل / IPA", fr: "Ale / IPA", es: "Ale / IPA" }, glass: "highball", color: "#c46a1c", foam: true, abv: 6, volume: 330 },
    dark: { label: { tr: "Koyu / stout", en: "Dark / stout", ru: "Тёмное / стаут", de: "Dunkel / Stout", ar: "داكنة / ستاوت", fr: "Brune / stout", es: "Negra / stout" }, glass: "highball", color: "#2b140a", opaque: true, foam: true, abv: 5.5, volume: 330 },
  },
  spirit: {
    whisky: { label: { tr: "Viski", en: "Whisky", ru: "Виски", de: "Whisky", ar: "ويسكي", fr: "Whisky", es: "Whisky" }, glass: "rocks", color: "#b5701f", ice: "sphere", abv: 43, volume: 40 },
    rum: { label: { tr: "Rom", en: "Rum", ru: "Ром", de: "Rum", ar: "رم", fr: "Rhum", es: "Ron" }, glass: "rocks", color: "#8a4314", abv: 40, volume: 40 },
    brandy: { label: { tr: "Konyak / brendi", en: "Cognac / brandy", ru: "Коньяк / бренди", de: "Cognac / Brandy", ar: "كونياك / براندي", fr: "Cognac / brandy", es: "Coñac / brandy" }, glass: "nicknora", color: "#9a4e18", abv: 40, volume: 40 },
    agave: { label: { tr: "Tekila / meskal", en: "Tequila / mezcal", ru: "Текила / мескаль", de: "Tequila / Mezcal", ar: "تكيلا / ميزكال", fr: "Tequila / mezcal", es: "Tequila / mezcal" }, glass: "rocks", color: "#efe3b8", abv: 40, volume: 40 },
    clear: { label: { tr: "Cin / votka", en: "Gin / vodka", ru: "Джин / водка", de: "Gin / Wodka", ar: "جن / فودكا", fr: "Gin / vodka", es: "Ginebra / vodka" }, glass: "rocks", color: "#f2f3ec", ice: "cube", abv: 40, volume: 40 },
    anise: { label: { tr: "Rakı / anason", en: "Rakı / anise", ru: "Ракы / анисовая", de: "Rakı / Anis", ar: "عرق / يانسون", fr: "Rakı / anisé", es: "Rakı / anís" }, glass: "raki", color: "#eeece2", opaque: true, abv: 45, volume: 70 },
    sake: { label: { tr: "Sake / shochu", en: "Sake / shochu", ru: "Саке / сётю", de: "Sake / Shochu", ar: "ساكي / شوتشو", fr: "Saké / shōchū", es: "Sake / shochu" }, glass: "ochoko", color: "#f5f1de", abv: 15, volume: 90 },
    liqueur: { label: { tr: "Likör / digestif", en: "Liqueur / digestif", ru: "Ликёр / дижестив", de: "Likör / Digestif", ar: "ليكيور / هاضم", fr: "Liqueur / digestif", es: "Licor / digestivo" }, glass: "nicknora", color: "#6f8f2a", abv: 40, volume: 40 },
  },
  other: {
    coffee: { label: { tr: "Kahve", en: "Coffee", ru: "Кофе", de: "Kaffee", ar: "قهوة", fr: "Café", es: "Café" }, glass: "fincan", color: "#3a1d0e", opaque: true, abv: 0, volume: 70 },
    tea: { label: { tr: "Çay", en: "Tea", ru: "Чай", de: "Tee", ar: "شاي", fr: "Thé", es: "Té" }, glass: "istikan", color: "#9e2d14", abv: 0, volume: 100 },
    soft: { label: { tr: "Meşrubat / limonata", en: "Soft drink / lemonade", ru: "Безалкогольный напиток / лимонад", de: "Softdrink / Limonade", ar: "مشروب غازي / ليموناضة", fr: "Soda / limonade", es: "Refresco / limonada" }, glass: "highball", color: "#ecc86a", ice: "cube", abv: 0, volume: 250 },
    water: { label: { tr: "Su / maden suyu", en: "Water / sparkling water", ru: "Вода / минеральная", de: "Wasser / Sprudel", ar: "ماء / ماء فوّار", fr: "Eau / eau pétillante", es: "Agua / agua con gas" }, glass: "highball", color: "#e6f2f8", abv: 0, volume: 250 },
    juice: { label: { tr: "Taze meyve suyu", en: "Fresh juice", ru: "Свежевыжатый сок", de: "Frischer Saft", ar: "عصير طازج", fr: "Jus frais", es: "Zumo natural" }, glass: "highball", color: "#f29a2e", opaque: true, abv: 0, volume: 250 },
    // the line that opens the guest Atelier: an empty glass, the guest fills it (src/lib/atelier.ts)
    atelier: { label: { tr: "Kendi kokteylin (Atelier)", en: "Your own cocktail (Atelier)", ru: "Свой коктейль (Atelier)", de: "Ihr eigener Cocktail (Atelier)", ar: "كوكتيلك الخاص (Atelier)", fr: "Votre propre cocktail (Atelier)", es: "Su propio cóctel (Atelier)" }, glass: "coupe", color: "transparent", abv: 0, volume: 0 },
  },
  food: {
    meze: { label: { tr: "Meze / tabak", en: "Small plate", ru: "Закуска", de: "Kleiner Teller", ar: "طبق صغير", fr: "Petite assiette", es: "Plato pequeño" }, glass: "coupe", color: "#000", abv: 0, volume: 0 },
    snack: { label: { tr: "Atıştırmalık", en: "Bar snack", ru: "Снек к бару", de: "Barsnack", ar: "وجبة خفيفة", fr: "En-cas", es: "Picoteo" }, glass: "coupe", color: "#000", abv: 0, volume: 0 },
    sweet: { label: { tr: "Tatlı", en: "Dessert", ru: "Десерт", de: "Dessert", ar: "حلوى", fr: "Dessert", es: "Postre" }, glass: "coupe", color: "#000", abv: 0, volume: 0 },
  },
};

export const kindOf = (it: Pick<MenuItem, "kind">): ItemKind => it.kind ?? "cocktail";
export const styleOf = (it: Pick<MenuItem, "kind" | "details">) => {
  const k = kindOf(it);
  if (k === "cocktail") return undefined;
  const table = STYLES[k];
  return table[it.details?.style ?? ""] ?? Object.values(table)[0];
};

export function lookOf(it: Pick<MenuItem, "kind" | "details" | "recipe">, cocktailColor?: { color: string; opaque: boolean }): Look {
  const k = kindOf(it);
  if (k === "food") return { kind: "plate", style: it.details?.style ?? "meze", dish: it.details?.plate };
  if (k === "cocktail" && it.recipe) {
    const r = it.recipe;
    return { kind: "glass", glass: r.glass, color: cocktailColor?.color ?? "#e8dcc0", opaque: cocktailColor?.opaque ?? false, ice: r.ice, method: r.method, garnish: r.garnish };
  }
  const s = styleOf(it)!;
  return { kind: "glass", glass: s.glass, color: it.details?.color ?? s.color, opaque: Boolean(s.opaque), ice: s.ice ?? "none", method: s.foam ? "dryshake" : "build", garnish: "none" };
}
