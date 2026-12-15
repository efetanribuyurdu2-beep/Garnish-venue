/**
 * The seasons' drinks (see src/lib/seasons.ts). They join COCKTAILS with world "all"
 * and a `season`, so every recipe page, share link, party and My Bar works for them;
 * the menus show them under the season's heading while it is on.
 *
 * Yılbaşı: ten drinks for the last night of the year, three of them alcohol-free.
 */
import type { Cocktail, L } from "../types";

const l = (tr: string, en: string): L => ({ tr, en });
const YB = { world: "all", season: "yilbasi" } as const;
const MENU = l("Yılbaşı menüsü", "The New Year menu");
const p = (...parts: [string, number, boolean?][]) => parts.map(([id, ml, top]) => ({ id, ml, ...(top ? { top: true } : {}) }));

export const SEASON_DRINKS: Cocktail[] = [
  {
    ...YB, id: "nar-royale", name: l("Nar Royale", "Pomegranate Royale"), root: "highball", parent: "kir-royal",
    glass: "flute", ice: "none", method: "build", garnish: "pomegranate",
    parts: p(["pomegranate", 20], ["grenadine", 7.5], ["champagne", 100, true]),
    origin: MENU,
    story: l(
      "Anadolu'da yeni yıla girerken kapının eşiğinde nar kırılır: ne kadar çok tane saçılırsa yıl o kadar bereketli gelir, derler. Burada taneler kadehte, köpüğün içinde.",
      "In Anatolia a pomegranate is broken on the threshold as the year turns: the more seeds scatter, they say, the more plentiful the year. Here the seeds are in the glass, in the bubbles.",
    ),
    moods: ["celebrate", "romantic", "party"],
    note: l("Nar suyunu ve nar şurubunu (grenadine) soğuk kadehe koy, köpüklüyü kadehi yatırarak yavaşça doldur; tanelerle bitir.", "Pour the pomegranate juice and grenadine into a chilled flute, tilt it and fill slowly with the sparkling wine; finish with the seeds."),
  },
  {
    ...YB, id: "champagne-cocktail", name: l("Şampanya Kokteyli", "Champagne Cocktail"), root: "oldfashioned", parent: "old-fashioned", year: "1862",
    glass: "flute", ice: "none", method: "build", garnish: "lemon-twist",
    parts: p(["demerara", 5], ["angostura", 3], ["champagne", 120, true]),
    origin: l("ABD, 1862", "USA, 1862"),
    story: l(
      "Jerry Thomas'ın 1862 tarihli kitabındaki en eski kutlama kokteyli: bitterle ıslatılmış bir şeker küpü, üstüne şampanya. Küp eridikçe dipten ince bir kabarcık sütunu yükselir.",
      "The oldest celebration drink in Jerry Thomas's book of 1862: a sugar cube soaked in bitters, topped with champagne. As the cube dissolves, a fine column of bubbles rises from the bottom.",
    ),
    moods: ["celebrate", "romantic"],
    note: l("Bir şeker küpünü kadehin dibine koy, bitteri üstüne damlat, şampanyayla doldur. Küp yoksa 5 ml demerara şurubu.", "Drop a sugar cube into the glass, soak it with the bitters and fill with champagne. No cube: 5 ml demerara syrup."),
  },
  {
    ...YB, id: "sicak-sarap", name: l("Sıcak Şarap", "Mulled Wine"), root: "highball",
    glass: "toddy", ice: "none", method: "build", garnish: "star-anise",
    parts: p(["red-wine", 120], ["orange", 30], ["lemon", 10], ["honey", 10], ["cinnamon-syrup", 10]),
    origin: l("Avrupa'nın kış pazarları ve İstanbul'un ara sokakları", "Europe's winter markets and the side streets of Istanbul"),
    story: l(
      "Romalılardan beri baharatla ısıtılan şarap bugün Viyana'nın Noel pazarlarından Beyoğlu'nun ara sokaklarına kadar kışın kokusu: tarçın, portakal, bal ve yıldız anason.",
      "Wine warmed with spices since the Romans, and today the smell of winter from Vienna's Christmas markets to the back streets of Beyoğlu: cinnamon, orange, honey and star anise.",
    ),
    moods: ["fireside", "celebrate"],
    note: l("Kaynatmadan, buğusu çıkana kadar ısıt (70 °C civarı): kaynarsa alkol de koku da uçar. Buz yok.", "Warm until it steams, never to a boil (about 70 °C): boiling drives off the alcohol and the scent. No ice."),
  },
  {
    ...YB, id: "cayli-toddy", name: l("Çaylı Toddy", "Tea Toddy"), root: "highball",
    glass: "toddy", ice: "none", method: "build", garnish: "lemon-wheel",
    parts: p(["scotch", 45], ["honey", 15], ["lemon", 10], ["black-tea", 100]),
    origin: l("Britanya, 1700'ler; demli çayla", "Britain, 1700s; with brewed Turkish tea"),
    story: l(
      "Adı Hindistan'ın palmiye özü 'taddy'den, alışkanlığı 18. yüzyıl Britanya'sından: soğuk gecelerin viski, bal ve limonu. Sıcak suyun yerinde demli çay, ince belli bardaktan tanıdık o tavşan kanı renk.",
      "Its name comes from India's palm sap, 'taddy'; the habit from eighteenth-century Britain: whisky, honey and lemon for cold nights. Here brewed Turkish tea takes the hot water's place, in that familiar deep red.",
    ),
    moods: ["fireside", "nightcap"],
    note: l("Balı önce viskide erit, limonu ekle, çayı demlikten sıcak doldur.", "Melt the honey in the whisky first, add the lemon, then fill with hot tea straight from the pot."),
  },
  {
    ...YB, id: "buyuk-ikramiye", name: l("Büyük İkramiye", "The Jackpot"), root: "sidecar", parent: "sidecar",
    glass: "coupe", ice: "none", method: "shake", garnish: "edible-glitter",
    parts: p(["cognac", 30], ["mandarin", 30], ["cointreau", 10], ["champagne", 60, true]),
    origin: MENU,
    story: l(
      "Türkiye'de yılın son gecesi piyangonun büyük çekilişiyle geçer: masada mandalina, elde bilet. Mandalinalı bir Sidecar, köpüklüyle tamamlanır ve altın sim gibi parlar; kazanan bilet bu kadehte.",
      "In Turkey the last night of the year belongs to the lottery's great draw: mandarins on the table, a ticket in hand. A mandarin Sidecar, crowned with sparkling wine and gleaming like gold leaf: the winning ticket is in this glass.",
    ),
    moods: ["celebrate", "party"],
    note: l("Konyak, mandalina ve portakal likörünü buzla çalkala, soğuk kadehe süz, köpüklüyle tamamla.", "Shake the cognac, mandarin and orange liqueur with ice, strain into a chilled coupe and top with the sparkling wine."),
  },
  {
    ...YB, id: "geri-sayim", name: l("Geri Sayım", "Countdown"), root: "martini", parent: "manhattan",
    glass: "nicknora", ice: "none", method: "stir", garnish: "orange-twist",
    parts: p(["cognac", 45], ["px-sherry", 15], ["orange-bitters", 2], ["chocolate-bitters", 1]),
    origin: MENU,
    story: l(
      "On ikiye beş kala karıştırılan son içki: konyak, Pedro Ximénez şerisinin kuru üzüm tatlılığı, portakal ve kakao. Kadeh boşaldığında yıl da biter.",
      "The last drink, stirred at five to midnight: cognac, the raisin sweetness of Pedro Ximénez, orange and cocoa. When the glass is empty, so is the year.",
    ),
    moods: ["nightcap", "celebrate"],
  },
  {
    ...YB, id: "kar-tanesi", name: l("Kar Tanesi", "Snowflake"), root: "flip",
    glass: "coupe", ice: "none", method: "shake", garnish: "nutmeg",
    parts: p(["vodka", 30], ["cacao-blanc", 20], ["cream", 30], ["vanilla-syrup", 5]),
    origin: MENU,
    story: l(
      "Beyaz kakao, krema ve vanilya: kadehte ilk kar. Brandy Alexander'ın kar beyazı kuzeni, gece yarısından sonra tatlının yerine.",
      "White cacao, cream and vanilla: the first snow in a glass. The snow-white cousin of the Brandy Alexander, in place of dessert after midnight.",
    ),
    moods: ["nightcap", "romantic"],
  },
  {
    ...YB, id: "mandalina-gazozu", name: l("Mandalina Gazozu", "Mandarin Soda"), root: "highball",
    glass: "highball", ice: "collins", method: "build", garnish: "orange-slice",
    parts: p(["mandarin", 60], ["lemon", 10], ["honey", 10], ["soda", 90, true]),
    origin: MENU,
    story: l(
      "Kaloriferin üstünde kuruyan mandalina kabukları: kışın en tanıdık kokusu. Taze sıkılmış mandalina, limon, bal ve soda; alkolsüz ve köpüklü.",
      "Mandarin peels drying on the radiator: the most familiar smell of winter. Fresh-squeezed mandarin, lemon, honey and soda; alcohol-free and fizzing.",
    ),
    moods: ["party", "brunch"],
  },
  {
    ...YB, id: "tarcinli-elma", name: l("Tarçınlı Elma", "Spiced Apple"), root: "highball",
    glass: "toddy", ice: "none", method: "build", garnish: "star-anise",
    parts: p(["apple", 140], ["lemon", 20], ["cinnamon-syrup", 10]),
    origin: MENU,
    story: l(
      "Sıcak şarabın alkolsüz kardeşi: elma suyu, tarçın ve yıldız anason birlikte ısınır, ev kurabiye kokar. Çocukların ve direksiyondakilerin kadehi de kalksın diye.",
      "Mulled wine's alcohol-free sibling: apple juice, cinnamon and star anise warmed together until the house smells of biscuits. So the children and the drivers can raise a glass too.",
    ),
    moods: ["fireside", "brunch"],
    note: l("Hepsini buğusu çıkana kadar ısıt, kaynatma. Buz yok.", "Warm everything until it steams; do not boil. No ice."),
  },
  {
    ...YB, id: "kis-isiltisi", name: l("Kış Işıltısı", "Winter Sparkle"), root: "highball",
    glass: "wine", ice: "cube", method: "build", garnish: "rosemary",
    parts: p(["cranberry", 60], ["rosemary-syrup", 10], ["lime", 10], ["zero-sparkling", 90, true]),
    origin: MENU,
    story: l(
      "Turna yemişi, biberiye ve alkolsüz köpüklü: kadehte küçük bir çam ağacı. Gece yarısı herkesin elinde bir kadeh olsun diye.",
      "Cranberry, rosemary and alcohol-free sparkling wine: a little fir tree in the glass. So that everyone has a glass in hand at midnight.",
    ),
    moods: ["celebrate", "party"],
  },
];
