import type { L, MenuLang, MoreLang } from "@/core/types";

/**
 * The guest languages. Turkish is the bar's own; English is the fallback for
 * every other language (a line the bar has not translated shows its English).
 * `native` is how the language names itself in the switch; `locale` formats
 * money, percentages and dates (Arabic keeps Western digits, as on the printed list).
 */
export const LANGS: MenuLang[] = ["tr", "en", "ru", "de", "ar", "fr", "es"];
export const LANG: Record<MenuLang, { native: string; code: string; locale: string; dir: "ltr" | "rtl"; tr: string }> = {
  tr: { native: "Türkçe", code: "TR", locale: "tr-TR", dir: "ltr", tr: "Türkçe" },
  en: { native: "English", code: "EN", locale: "en-GB", dir: "ltr", tr: "İngilizce" },
  ru: { native: "Русский", code: "RU", locale: "ru-RU", dir: "ltr", tr: "Rusça" },
  de: { native: "Deutsch", code: "DE", locale: "de-DE", dir: "ltr", tr: "Almanca" },
  ar: { native: "العربية", code: "AR", locale: "ar-u-nu-latn", dir: "rtl", tr: "Arapça" },
  fr: { native: "Français", code: "FR", locale: "fr-FR", dir: "ltr", tr: "Fransızca" },
  es: { native: "Español", code: "ES", locale: "es-ES", dir: "ltr", tr: "İspanyolca" },
};
export const isLang = (v: unknown): v is MenuLang => typeof v === "string" && v in LANG;
export const locale = (lang: MenuLang) => LANG[lang].locale;
export const dir = (lang: MenuLang) => LANG[lang].dir;

/** a text in this language, else English, else Turkish */
/**
 * The Garnish library (ingredients, cocktails, kitchen, menu headings) is
 * written in Turkish and English. Its other languages live in server-only
 * tables keyed by the English text (`src/lib/library.ts` registers them), so a
 * bar's line copied from the library is translated as long as its English is
 * unchanged, and the tables never ship to the phone.
 */
let library: ((en: string, lang: MoreLang) => string | undefined) | undefined;
export const registerLibrary = (f: typeof library) => {
  library = f;
};

/** this language → the library's translation of the English → English → Turkish */
export const pick = (l: L | undefined, lang: MenuLang): string => {
  if (!l) return "";
  const own = l[lang];
  if (own) return own;
  if (library && l.en && lang !== "tr" && lang !== "en") {
    const lib = library(l.en, lang);
    if (lib) return lib;
  }
  return l.en || l.tr;
};

/** `l` with `langs` filled from the library: for text a client component picks itself */
export const localise = (l: L, langs: MenuLang[]): L => {
  const out: L = { ...l };
  for (const x of langs) if (x !== "tr" && x !== "en" && !out[x]) out[x] = pick(l, x);
  return out;
};
/** a table of texts per language ({ tr: {...}, en: {...}, ru: {...} }): this language's, else English */
export const tx = <T,>(table: { tr: T; en: T } & Partial<Record<MenuLang, T>>, lang: MenuLang): T => table[lang] ?? table.en;

/**
 * lang for a bar's own name, so capitals come out right in caps-only worlds:
 * a name with Turkish letters is Turkish ("Kına Gecesi" → "KINA GECESİ"),
 * anything else is treated as a foreign proper name ("Maison Noire" → "MAISON NOIRE").
 */
export const brandLang = (name: string): "tr" | "en" => (/[çğıİöşüÇĞÖŞÜ]/.test(name) ? "tr" : "en");

/**
 * lang for a name, so capitals come out right in caps-only worlds. A name that
 * reads the same in both languages is a proper name: Turkish if it has Turkish
 * letters ("Kalecik Karası" → KALECİK), foreign otherwise ("Negroni" → NEGRONI).
 */
export const nameLang = (l: L): "tr" | "en" | undefined => (l.tr === l.en ? brandLang(l.tr) : undefined);


export function money(kurus: number, currency: string, lang: MenuLang) {
  return new Intl.NumberFormat(locale(lang), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: kurus % 100 ? 2 : 0,
  }).format(kurus / 100);
}

/** strength as written in each language: "%14,8" in Turkish, "14.8%" in English */
export const percent = (fraction: number, lang: MenuLang, digits = 1) =>
  new Intl.NumberFormat(locale(lang), { style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(fraction);

const DICT = {
  // ru · de · ar · fr · es: guest menus only; see LANG
  menu: { tr: "Menü", en: "Menu", ru: "Меню", de: "Karte", ar: "القائمة", fr: "Carte", es: "Carta" },
  zeroOnly: { tr: "Yalnızca alkolsüz", en: "Alcohol-free only", ru: "Только безалкогольные", de: "Nur alkoholfrei", ar: "بدون كحول فقط", fr: "Sans alcool uniquement", es: "Solo sin alcohol" },
  avoid: { tr: "İçermesin", en: "Leave out", ru: "Без", de: "Ohne", ar: "بدون", fr: "Sans", es: "Sin" },
  bigText: { tr: "Büyük yazı", en: "Large text", ru: "Крупный шрифт", de: "Große Schrift", ar: "خط كبير", fr: "Grands caractères", es: "Letra grande" },
  none: { tr: "Bu seçimle eşleşen içki yok.", en: "No drink matches this choice.", ru: "Под этот выбор нет напитков.", de: "Kein Getränk passt zu dieser Auswahl.", ar: "لا يوجد مشروب يطابق هذا الاختيار.", fr: "Aucune boisson ne correspond à ce choix.", es: "Ninguna bebida coincide con esta elección." },
  zeroAlso: { tr: "Alkolsüz de var", en: "Also alcohol-free", ru: "Есть и безалкогольный", de: "Auch alkoholfrei", ar: "متوفر أيضًا بدون كحول", fr: "Existe aussi sans alcool", es: "También sin alcohol" },
  zero: { tr: "Alkolsüz", en: "Alcohol-free", ru: "Безалкогольный", de: "Alkoholfrei", ar: "بدون كحول", fr: "Sans alcool", es: "Sin alcohol" },
  original: { tr: "Orijinal", en: "Original", ru: "Оригинал", de: "Original", ar: "الأصلي", fr: "Original", es: "Original" },
  volume: { tr: "Hacim", en: "Volume", ru: "Объём", de: "Menge", ar: "الحجم", fr: "Volume", es: "Volumen" },
  strength: { tr: "Alkol", en: "Strength", ru: "Крепость", de: "Alkoholgehalt", ar: "نسبة الكحول", fr: "Degré", es: "Graduación" },
  alcohol: { tr: "Saf alkol", en: "Pure alcohol", ru: "Чистый алкоголь", de: "Reiner Alkohol", ar: "كحول صافٍ", fr: "Alcool pur", es: "Alcohol puro" },
  energy: { tr: "Enerji", en: "Energy", ru: "Энергия", de: "Energie", ar: "الطاقة", fr: "Énergie", es: "Energía" },
  allergens: { tr: "Alerjenler", en: "Allergens", ru: "Аллергены", de: "Allergene", ar: "مسببات الحساسية", fr: "Allergènes", es: "Alérgenos" },
  noAllergens: { tr: "Bildirilmesi gereken alerjen yok", en: "No declarable allergens", ru: "Аллергенов, подлежащих указанию, нет", de: "Keine deklarationspflichtigen Allergene", ar: "لا توجد مسببات حساسية يلزم التصريح بها", fr: "Aucun allergène à déclarer", es: "Sin alérgenos de declaración obligatoria" },
  inside: { tr: "İçinde", en: "What's inside", ru: "Состав", de: "Was drin ist", ar: "المكونات", fr: "Composition", es: "Ingredientes" },
  garnish: { tr: "Süsleme", en: "Garnish", ru: "Украшение", de: "Garnitur", ar: "الزينة", fr: "Garniture", es: "Decoración" },
  taste: { tr: "Tat profili", en: "Taste", ru: "Вкус", de: "Geschmack", ar: "المذاق", fr: "Goût", es: "Sabor" },
  facts: { tr: "Bilgiler", en: "Facts", ru: "Сведения", de: "Angaben", ar: "معلومات", fr: "Informations", es: "Información" },
  back: { tr: "Menüye dön", en: "Back to the menu", ru: "Назад к меню", de: "Zurück zur Karte", ar: "العودة إلى القائمة", fr: "Retour à la carte", es: "Volver a la carta" },
  estimate: {
    tr: "Enerji ve alkol değerleri tarifinden hesaplanmış tahminlerdir. Alerjen bilgisi için lütfen personelimize danışın.",
    en: "Energy and alcohol values are estimates calculated from the recipe. Please ask our staff about allergens.",
    ru: "Энергетическая ценность и крепость рассчитаны по рецепту и являются приблизительными. Об аллергенах, пожалуйста, спросите наш персонал.",
    de: "Energie- und Alkoholwerte sind aus dem Rezept berechnete Schätzungen. Bitte fragen Sie unser Personal nach Allergenen.",
    ar: "قيم الطاقة والكحول تقديرات محسوبة من الوصفة. يُرجى سؤال فريقنا عن مسببات الحساسية.",
    fr: "Les valeurs énergétiques et le degré d'alcool sont des estimations calculées d'après la recette. Pour les allergènes, adressez-vous à notre équipe.",
    es: "Los valores de energía y alcohol son estimaciones calculadas a partir de la receta. Consulte a nuestro personal sobre los alérgenos.",
  },
  printed: { tr: "Basılı menümüzü personelimizden isteyebilirsiniz.", en: "A printed menu is available from our staff.", ru: "Печатное меню можно попросить у персонала.", de: "Eine gedruckte Karte erhalten Sie bei unserem Personal.", ar: "يمكنكم طلب القائمة المطبوعة من فريقنا.", fr: "Une carte imprimée est disponible auprès de notre équipe.", es: "Puede pedir la carta impresa a nuestro personal." },
  prefs: { tr: "Tercihler", en: "Preferences", ru: "Предпочтения", de: "Vorlieben", ar: "التفضيلات", fr: "Préférences", es: "Preferencias" },
  clear: { tr: "Temizle", en: "Clear", ru: "Сбросить", de: "Zurücksetzen", ar: "مسح", fr: "Effacer", es: "Borrar" },
  done: { tr: "Menüye dön", en: "Show the menu", ru: "Показать меню", de: "Karte zeigen", ar: "عرض القائمة", fr: "Voir la carte", es: "Ver la carta" },
  chosen: { tr: "Barmenin seçimi", en: "Bartender's choice", ru: "Выбор бармена", de: "Empfehlung des Barkeepers", ar: "اختيار الساقي", fr: "Le choix du barman", es: "La elección del bartender" },
  avoidHint: { tr: "Seçtiğiniz alerjeni içeren içkiler gizlenir.", en: "Drinks containing the allergens you pick are hidden.", ru: "Напитки с выбранными аллергенами будут скрыты.", de: "Getränke mit den gewählten Allergenen werden ausgeblendet.", ar: "تُخفى المشروبات التي تحتوي على مسببات الحساسية التي تختارها.", fr: "Les boissons contenant les allergènes choisis sont masquées.", es: "Se ocultan las bebidas que contienen los alérgenos elegidos." },
  close: { tr: "Kapat", en: "Close", ru: "Закрыть", de: "Schließen", ar: "إغلاق", fr: "Fermer", es: "Cerrar" },
  without: { tr: "yok", en: "free", ru: "без", de: "frei", ar: "بدون", fr: "sans", es: "sin" },
  strengthNote: { tr: "alkol", en: "abv", ru: "алк.", de: "Alk.", ar: "كحول", fr: "alc.", es: "alc." },
  showing: { tr: "Gösterilen", en: "Showing", ru: "Показано", de: "Angezeigt", ar: "المعروض", fr: "Affichage", es: "Mostrando" },
  poweredBy: { tr: "Garnish ile hazırlandı", en: "Made with Garnish", ru: "Сделано с Garnish", de: "Gemacht mit Garnish", ar: "صُنع باستخدام Garnish", fr: "Réalisé avec Garnish", es: "Hecho con Garnish" },
  f_sweet: { tr: "Tatlı", en: "Sweet", ru: "Сладкий", de: "Süß", ar: "حلو", fr: "Sucré", es: "Dulce" },
  f_sour: { tr: "Ekşi", en: "Sour", ru: "Кислый", de: "Sauer", ar: "حامض", fr: "Acidulé", es: "Ácido" },
  f_bitter: { tr: "Acı", en: "Bitter", ru: "Горький", de: "Bitter", ar: "مُرّ", fr: "Amer", es: "Amargo" },
  f_strong: { tr: "Sert", en: "Strong", ru: "Крепкий", de: "Kräftig", ar: "قوي", fr: "Corsé", es: "Fuerte" },
  f_fresh: { tr: "Ferah", en: "Fresh", ru: "Свежий", de: "Frisch", ar: "منعش", fr: "Frais", es: "Fresco" },
  f_aromatic: { tr: "Aromatik", en: "Aromatic", ru: "Ароматный", de: "Aromatisch", ar: "عطري", fr: "Aromatique", es: "Aromático" },
  illustrative: { tr: "Temsili görsel", en: "Illustrative photo", ru: "Иллюстративное фото", de: "Symbolbild", ar: "صورة توضيحية", fr: "Photo d'illustration", es: "Foto ilustrativa" },
  photo: { tr: "Fotoğraf", en: "Photo", ru: "Фото", de: "Foto", ar: "تصوير", fr: "Photo", es: "Foto" },
  photosIllustrative: { tr: "Fotoğraflar temsilidir.", en: "Photographs are illustrative.", ru: "Фотографии носят иллюстративный характер.", de: "Die Fotos sind Symbolbilder.", ar: "الصور توضيحية.", fr: "Les photos sont données à titre d'illustration.", es: "Las fotografías son ilustrativas." },
  counted: { tr: "Menünün kullanımı anonim olarak sayılır; kişisel veri tutulmaz.", en: "Use of this menu is counted anonymously; no personal data is kept.", ru: "Использование меню учитывается анонимно; личные данные не хранятся.", de: "Die Nutzung dieser Karte wird anonym gezählt; es werden keine personenbezogenen Daten gespeichert.", ar: "يُحتسب استخدام هذه القائمة دون الكشف عن الهوية؛ لا تُحفظ أي بيانات شخصية.", fr: "L'utilisation de cette carte est comptée de façon anonyme ; aucune donnée personnelle n'est conservée.", es: "El uso de esta carta se cuenta de forma anónima; no se guardan datos personales." },
  draftTitle: { tr: "Taslak önizleme", en: "Draft preview", ru: "Черновик", de: "Entwurfsvorschau", ar: "معاينة المسودة", fr: "Aperçu du brouillon", es: "Vista previa del borrador" },
  draftBody: { tr: "Menü henüz yayında değil; bu bağlantıyı bilenler görebilir. {d} tarihine kadar geçerli.", en: "Not published yet: only people with this link can see it. Valid until {d}.", ru: "Меню ещё не опубликовано: его видят только те, у кого есть эта ссылка. Действует до {d}.", de: "Noch nicht veröffentlicht: nur Personen mit diesem Link sehen sie. Gültig bis {d}.", ar: "لم تُنشر بعد: يراها فقط من لديه هذا الرابط. صالح حتى {d}.", fr: "Pas encore publiée : seules les personnes ayant ce lien la voient. Valable jusqu'au {d}.", es: "Aún no publicada: solo la ven quienes tienen este enlace. Válido hasta el {d}." },
  otherWorlds: { tr: "Diğer dünyalar", en: "Other worlds", ru: "Другие миры", de: "Andere Welten", ar: "عوالم أخرى", fr: "Autres mondes", es: "Otros mundos" },
  nineWorlds: { tr: "Dokuz dünya", en: "Nine worlds", ru: "Девять миров", de: "Neun Welten", ar: "تسعة عوالم", fr: "Neuf mondes", es: "Nueve mundos" },
  startDesign: { tr: "Tasarlamaya başla", en: "Start designing", ru: "Начать", de: "Loslegen", ar: "ابدأ التصميم", fr: "Commencer", es: "Empezar a diseñar" },
  ownCocktail: { tr: "Kendi kokteylin", en: "Your own cocktail", ru: "Свой коктейль", de: "Ihr eigener Cocktail", ar: "كوكتيلك الخاص", fr: "Votre propre cocktail", es: "Su propio cóctel" },
  language: { tr: "Dil", en: "Language", ru: "Язык", de: "Sprache", ar: "اللغة", fr: "Langue", es: "Idioma" },
} satisfies Record<string, L>;

export type Key = keyof typeof DICT;
export const t = (key: Key, lang: MenuLang): string => pick(DICT[key], lang);

export const readLang = (v: string | string[] | undefined, allowed: MenuLang[]): MenuLang =>
  (allowed as string[]).includes(String(v)) ? (v as MenuLang) : allowed[0];
