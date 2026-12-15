import type { L, WorldId } from "../types";

/** Who a world is: its name, the bar the Atelier becomes, its host's welcome. */
export interface World {
  id: WorldId;
  name: L;
  tagline: L;
  intro: L;
  collection: L; // name of the exclusive collection
  bar: L; // the bar the Atelier becomes in this world
  greeting: L; // the bartender's welcome
  swatch: [string, string, string]; // bg, accent, accent2 for previews
  password?: { answer: string; said: string; hint: L }; // said: how the man at the door whispers it
}

/** One drawn motif: an SVG body in a w × h box. */
export interface Art {
  w: number;
  h: number;
  body: string;
}

/** The motifs themeKit.ts turns into a world's CSS variables. */
export interface Kit {
  band: Art;
  track: Art;
  thumb: Art;
  corner: Art; // drawn as top-left, 40×40
  emblem: Art;
  counter: Art;
  wall: Art;
}

/**
 * A world, in one folder (src/core/worlds/<id>/): who it is, the Google Fonts families its rules and
 * drawings name (`display` first: its name on the cards that show every world), the motifs of
 * its theme kit; its CSS is world.css beside it, served in /theme/<id>.css.
 */
export interface WorldDef {
  world: World;
  fonts: string[];
  display: string;
  kit: Kit;
}
