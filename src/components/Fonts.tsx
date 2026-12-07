import { fontsHref } from "@/lib/fonts";
import type { Lang, WorldId } from "@/lib/types";

/** The Google Fonts stylesheet for these worlds (all of them when none are given), hoisted into <head> by React. */
export function Fonts({ worlds, lang }: { worlds?: WorldId[]; lang?: Lang }) {
  return <link rel="stylesheet" href={fontsHref(worlds, lang)} precedence="fonts" />;
}
