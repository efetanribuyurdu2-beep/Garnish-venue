import type { WorldId } from "../types";
import type { WorldDef } from "./types";
import { maison } from "./maison";
import { anatolia } from "./anatolia";
import { cosmos } from "./cosmos";
import { jazz } from "./jazz";
import { sakura } from "./sakura";
import { alchemist } from "./alchemist";
import { tiki } from "./tiki";
import { boreal } from "./boreal";
import { riviera } from "./riviera";

export type { World, WorldDef, Kit, Art } from "./types";

/**
 * Every world's definition, in the order the site shows them. A world lives in one folder:
 * index.ts (who it is, its fonts, its motifs), kit.ts (the motifs), world.css (its rules).
 * The older modules (data/worlds.ts, lib/fonts.ts, lib/themeKit.ts) read from here.
 */
export const WORLD_DEFS: Record<WorldId, WorldDef> = { maison, anatolia, cosmos, jazz, sakura, alchemist, tiki, boreal, riviera };
