import type { L } from "../types";

/**
 * "Şişe seçerken": what to look for on a label, never a brand (roadmap 0.7). It took the place of
 * the 19 "premium picks", which named bottles: Turkish law bars promoting alcohol (4250/6), and a
 * reader learns more from what a good bottle says on its label than from one name.
 */
const l = (tr: string, en: string): L => ({ tr, en });

export const CHOOSE: Record<string, L> = {
  gin: l(
    "Etikette \"London Dry\" yazsın, %40–47 arası. Ardıç önde olmalı; kokteylde %57'lik \"navy strength\" şişeler daha belirgin kalır.",
    "Look for \"London Dry\" on the label, 40–47%. Juniper should lead; a 57% \"navy strength\" bottle stands out more in a cocktail.",
  ),
  vodka: l(
    "Tahıldan ya da patatesten, %40. Kokteylde pahalısı fark ettirmez: kokusu temiz, ağızda yakmayanı seç.",
    "Grain or potato, 40%. In a cocktail the dearest one shows no difference: choose one that smells clean and does not burn.",
  ),
  "white-rum": l(
    "İspanyol tarzı (Küba, Porto Riko), kısa süre fıçıda bekletilip süzülmüş, kuru ve hafif, %40. Daiquiri için şeker eklenmemiş olanı.",
    "Spanish style (Cuba, Puerto Rico), briefly aged and filtered, dry and light, 40%. For a Daiquiri, one with no added sugar.",
  ),
  "aged-rum": l(
    "5–12 yıllık, eklenmiş şeker ve aroma olmayan; Jamaika ya da Barbados tarzı. Etiketteki yaş, karışımdaki en genç romun yaşıdır.",
    "5 to 12 years old, with no added sugar or flavouring; Jamaican or Barbadian style. The age on the label is that of the youngest rum in it.",
  ),
  "dark-rum": l(
    "Pekmez ve karamel notalı Demerara (Guyana) ya da Jamaika tarzı koyu rom; tiki için %40–57 arası.",
    "A Demerara (Guyana) or Jamaican dark rum with molasses and caramel; for tiki, 40–57%.",
  ),
  bourbon: l(
    "\"Straight bourbon\" yazsın (en az 2 yıl). Old Fashioned için %45–50 olanlar buzda kaybolmaz; \"bottled-in-bond\" %50 ve en az 4 yıllıktır.",
    "Look for \"straight bourbon\" (at least 2 years). At 45–50% it holds up over ice in an Old Fashioned; \"bottled-in-bond\" means 50% and at least 4 years.",
  ),
  rye: l(
    "En az %51 çavdar, \"straight rye\", %45–50. Manhattan ve Sazerac'ta baharatı taşıyan budur.",
    "At least 51% rye, \"straight rye\", 45–50%. It carries the spice in a Manhattan and a Sazerac.",
  ),
  scotch: l(
    "Kokteyle iyi bir blended Scotch yeter; tek başına içmek için 12 yıllık bir single malt. İslay'ın isli viskilerini az ve bilerek kullan.",
    "A good blended Scotch is enough for cocktails; for sipping, a 12-year-old single malt. Use Islay's smoky whiskies sparingly and on purpose.",
  ),
  "japanese-whisky": l(
    "Japonya'da damıtılıp en az 3 yıl orada yıllandırılan viskiye bak (üreticilerin 2024'ten beri uyduğu kural). Highball için hafif bir blend.",
    "Look for whisky distilled and aged at least 3 years in Japan (the makers' rule since 2024). For a highball, a light blend.",
  ),
  tequila: l(
    "Etikette \"%100 agave\" yazsın (\"mixto\" değil); blanco, %40. Katkısız (\"additive-free\") olanlar agavenin kendisini taşır.",
    "The label should say \"100% agave\" (not \"mixto\"); blanco, 40%. Additive-free bottles carry the agave itself.",
  ),
  mezcal: l(
    "Espadín agavesinden, \"joven\", %40–48; tek köyden (\"single village\") olanlar en karakterlisi. Az kullan: birkaç ml bile duman verir.",
    "Espadín agave, \"joven\", 40–48%; single-village bottles have the most character. Use little: a few ml is enough for smoke.",
  ),
  cognac: l(
    "Kokteyle VS ya da VSOP; XO'yu kadehte iç. \"Fine Champagne\" yazanlar daha zarif ve çiçeksidir.",
    "VS or VSOP for cocktails; drink the XO neat. Those marked \"Fine Champagne\" are finer and more floral.",
  ),
  raki: l(
    "Yaş üzümden (suma), çift ya da üç kez damıtılmış, %45. Meşe fıçıda dinlenmiş olanlar daha yumuşaktır.",
    "Made from fresh grapes (suma), double or triple distilled, 45%. Those rested in oak are softer.",
  ),
  sake: l(
    "Junmai ya da junmai ginjo: yalnızca pirinç, su, koji ve maya; ginjoda pirincin en fazla %60'ı kalır. Soğuk sakla, açınca bir haftada bitir.",
    "Junmai or junmai ginjo: only rice, water, koji and yeast; in a ginjo at most 60% of the grain remains. Keep it cold; finish it within a week of opening.",
  ),
  "sweet-vermouth": l(
    "İtalyan tarzı, %16–18, vanilya ve kakao notalı. Vermut bir şaraptır: açınca buzdolabında sakla, bir ay içinde bitir.",
    "Italian style, 16–18%, with vanilla and cocoa. Vermouth is a wine: once open, keep it in the fridge and finish it within a month.",
  ),
  "dry-vermouth": l(
    "Fransız tarzı, açık renkli, %17–18, ince ve çiçeksi. Martini'de tazeliği her şeydir: açınca buzdolabı, birkaç hafta.",
    "French style, pale, 17–18%, fine and floral. In a Martini freshness is everything: the fridge once open, a few weeks at most.",
  ),
  cointreau: l(
    "Kuru bir triple sec (%40) ya da konyak bazlı \"dry curaçao\". %15–25'lik şekerli triple sec'ler sour'un dengesini bozar.",
    "A dry triple sec (40%) or a cognac-based \"dry curaçao\". Sugary 15–25% triple secs throw a sour off balance.",
  ),
  elderflower: l(
    "Gerçek mürver çiçeğinden yapılmış, %20 civarı bir likör (şurup değil). Fazla tatlı gelirse ölçüyü yarıya indir.",
    "A liqueur of real elderflowers at about 20% (not a syrup). If it tastes too sweet, halve the measure.",
  ),
  champagne: l(
    "Kokteyle \"brut\" ya da \"extra brut\" yeter. Aynı yöntemle (şişede ikinci fermantasyon) yapılan crémant, cava ve yerli köpüklüler de olur. Çok soğuk aç.",
    "\"Brut\" or \"extra brut\" is enough for cocktails. Crémant, cava and other sparkling wines made the same way (second fermentation in the bottle) work too. Open it very cold.",
  ),
};
