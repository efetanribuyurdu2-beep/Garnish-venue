import type { L, PaletteId, WorldId } from "../types";
import { WORLD_DEFS } from "../worlds";
import type { World } from "../worlds/types";

export type { World } from "../worlds/types";

export const WORLDS: World[] = Object.values(WORLD_DEFS).map((d) => d.world);

export const PALETTES: { id: PaletteId; name: L; swatch: [string, string] }[] = [
  { id: "noir", name: { tr: "Noir & Or", en: "Noir & Or" }, swatch: ["#0b0b0b", "#c9a961"] },
  { id: "midnight", name: { tr: "Midnight", en: "Midnight" }, swatch: ["#0a1226", "#d4b56a"] },
  { id: "bordeaux", name: { tr: "Bordeaux", en: "Bordeaux" }, swatch: ["#2a0a12", "#e3c48e"] },
];

export const worldById = (id: WorldId) => WORLDS.find((w) => w.id === id)!;
