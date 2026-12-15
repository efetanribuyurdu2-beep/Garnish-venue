/**
 * Theme kit: hand-drawn SVG motifs for each world, turned into CSS custom
 * properties (data URIs). Every world gets:
 *   band    – tileable ornamental strip (dividers, borders)
 *   bandV   – the same strip turned vertical (page edge borders)
 *   track   – slider track tile
 *   thumb   – slider handle
 *   corner  – frame corner (rotated for all four corners)
 *   emblem  – small centre emblem
 *   counter – bar counter surface tile
 *   wall    – back-bar wall tile
 */
import type { WorldId } from "./types";
import type { Art, Kit } from "./worlds/types";
import { WORLD_DEFS } from "./worlds";

const svg = (a: Art, wrap = (b: string) => b) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${a.w}" height="${a.h}" viewBox="0 0 ${a.w} ${a.h}">${wrap(a.body)}</svg>`;
const uri = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;


export const KITS = Object.fromEntries(Object.values(WORLD_DEFS).map((d) => [d.world.id, d.kit])) as Record<WorldId, Kit>;

function kitVars(k: Kit) {
  const rot = (deg: number) => (b: string) => `<g transform="rotate(${deg} 20 20)">${b}</g>`;
  const bandV: Art = { w: k.band.h, h: k.band.w, body: `<g transform="translate(${k.band.h} 0) rotate(90)">${k.band.body}</g>` };
  return [
    `--band:${uri(svg(k.band))}`,
    `--band-w:${k.band.w}px`,
    `--band-h:${k.band.h}px`,
    `--bandV:${uri(svg(bandV))}`,
    `--track:${uri(svg(k.track))}`,
    `--track-h:${k.track.h}px`,
    `--thumb:${uri(svg(k.thumb))}`,
    `--thumb-w:${k.thumb.w}px`,
    `--thumb-h:${k.thumb.h}px`,
    `--c-tl:${uri(svg(k.corner))}`,
    `--c-tr:${uri(svg(k.corner, rot(90)))}`,
    `--c-br:${uri(svg(k.corner, rot(180)))}`,
    `--c-bl:${uri(svg(k.corner, rot(270)))}`,
    `--emblem:${uri(svg(k.emblem))}`,
    `--counter:${uri(svg(k.counter))}`,
    `--wall:${uri(svg(k.wall))}`,
  ].join(";");
}

/**
 * CSS that attaches the worlds' kits to [data-world] and to the cross-world cards (`.wc-<id>`:
 * the gate, /worlds, the passport, the transition). Every world when none is named.
 * Served as static files, one per world (/theme/<id>.css) and all of them (/theme/all.css).
 */
export function themeCSS(worlds?: WorldId[]): string {
  return (worlds ?? (Object.keys(KITS) as WorldId[]))
    .map((id) => `[data-world="${id}"],.wc-${id}{${kitVars(KITS[id])}}`)
    .join("\n");
}
