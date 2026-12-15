import type { Kit } from "../types";

/** Anatolia (kilim · çini · nazar): the motifs drawn into this world's CSS variables (themeKit.ts). */
const K = { red: "#7d1a16", indigo: "#1b2a5e", mustard: "#d9a521", cream: "#f1e4c8", tq: "#2fb7b0", cobalt: "#1d3f8f" };
const stepDiamond = (cx: number, cy: number, s: number, fill: string) =>
  `<path transform="translate(${cx} ${cy}) scale(${s})" d="M-3 -8 H3 V-5 H6 V-2 H9 V2 H6 V5 H3 V8 H-3 V5 H-6 V2 H-9 V-2 H-6 V-5 H-3 Z" fill="${fill}"/>`;
const eye = (cx: number, cy: number, s = 1) =>
  `<g transform="translate(${cx} ${cy}) scale(${s})"><path d="M0 -5 L5 0 L0 5 L-5 0Z" fill="${K.cream}"/><path d="M0 -2.4 L2.4 0 L0 2.4 L-2.4 0Z" fill="${K.indigo}"/></g>`;
const teeth = (w: number, c: string) => {
  let d = "M0 0";
  for (let x = 0; x <= w; x += 4) d += ` L${x} ${x % 8 === 0 ? 0 : 3.5}`;
  return `<path d="${d} L${w} 0Z" fill="${c}"/>`;
};
const nazar = (cx: number, cy: number, r: number) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#1d4aa6"/><circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="#f7f7f2"/><circle cx="${cx}" cy="${cy}" r="${r * 0.44}" fill="#58b4ea"/><circle cx="${cx}" cy="${cy}" r="${r * 0.22}" fill="#0d0d12"/><ellipse cx="${cx - r * 0.38}" cy="${cy - r * 0.5}" rx="${r * 0.25}" ry="${r * 0.12}" fill="#fff" opacity=".5" transform="rotate(-35 ${cx - r * 0.38} ${cy - r * 0.5})"/>`;
const tulip = (x: number, y: number, s: number, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 -26 C6 -16 14 -14 14 -2 C14 8 6 12 0 12 C-6 12 -14 8 -14 -2 C-14 -14 -6 -16 0 -26Z" fill="${K.red}"/><path d="M0 -20 C3 -10 4 0 0 12 C-4 0 -3 -10 0 -20Z" fill="#e35d5d"/><path d="M0 12 V30 M0 24 C-8 18 -12 20 -14 16 M0 20 C8 14 12 16 14 12" stroke="${K.tq}" stroke-width="2.4" fill="none"/></g>`;

export const kit: Kit = {
  band: {
    w: 48,
    h: 24,
    body: `<rect width="48" height="24" fill="${K.red}"/>${teeth(48, K.cream)}<g transform="translate(0 24) scale(1 -1)">${teeth(48, K.cream)}</g>${stepDiamond(24, 12, 1, K.indigo)}${stepDiamond(24, 12, 0.45, K.mustard)}<rect x="23" y="11" width="2" height="2" fill="${K.cream}"/>${eye(0, 12)}${eye(48, 12)}`,
  },
  track: { w: 16, h: 12, body: `<rect width="16" height="12" fill="${K.indigo}"/><path d="M0 9 L4 3 L8 9 L12 3 L16 9" stroke="${K.mustard}" stroke-width="2" fill="none"/><rect y="0" width="16" height="1.5" fill="${K.red}"/><rect y="10.5" width="16" height="1.5" fill="${K.red}"/>` },
  thumb: { w: 34, h: 34, body: nazar(17, 17, 15.5) },
  corner: {
    w: 40,
    h: 40,
    body: `<path d="M2 38 V2 H38" stroke="${K.mustard}" stroke-width="1.6" fill="none"/><path d="M6 30 V6 H30" stroke="${K.tq}" stroke-width=".8" fill="none"/>${tulip(15, 15, 0.32, -45)}<circle cx="27" cy="10" r="1.6" fill="${K.mustard}"/><circle cx="31" cy="10" r="1.6" fill="${K.mustard}"/><circle cx="29" cy="13.2" r="1.6" fill="${K.mustard}"/>`,
  },
  emblem: { w: 40, h: 40, body: nazar(20, 20, 17) },
  counter: {
    w: 120,
    h: 120,
    body: `<rect width="120" height="120" fill="${K.red}"/>
      <rect y="0" width="120" height="10" fill="${K.indigo}"/><rect y="110" width="120" height="10" fill="${K.indigo}"/>
      ${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 8} 10 l4 -6 l4 6Z" fill="${K.mustard}"/><path d="M${i * 8} 110 l4 6 l4 -6Z" fill="${K.mustard}"/>`).join("")}
      ${stepDiamond(60, 60, 4.2, K.indigo)}${stepDiamond(60, 60, 3.2, K.cream)}${stepDiamond(60, 60, 2.5, K.red)}${stepDiamond(60, 60, 1.5, K.mustard)}${stepDiamond(60, 60, 0.7, K.indigo)}
      <path d="M60 22 v-6 h-6 M60 22 v-6 h6 M60 98 v6 h-6 M60 98 v6 h6 M22 60 h-6 v-6 M22 60 h-6 v6 M98 60 h6 v-6 M98 60 h6 v6" stroke="${K.cream}" stroke-width="2.6" fill="none"/>
      ${eye(0, 60, 1.6)}${eye(120, 60, 1.6)}${eye(20, 24, 1)}${eye(100, 24, 1)}${eye(20, 96, 1)}${eye(100, 96, 1)}
      <path d="M8 40 l6 -6 l6 6 l-6 6Z M100 40 l6 -6 l6 6 l-6 6Z M8 80 l6 -6 l6 6 l-6 6Z M100 80 l6 -6 l6 6 l-6 6Z" fill="${K.tq}"/>`,
  },

  wall: {
    w: 60,
    h: 60,
    body: `<rect width="60" height="60" fill="#eef0f2"/><path d="M30 6 L36 24 L54 30 L36 36 L30 54 L24 36 L6 30 L24 24Z" fill="${K.cobalt}"/><path d="M30 16 L33 27 L44 30 L33 33 L30 44 L27 33 L16 30 L27 27Z" fill="${K.tq}"/><circle cx="30" cy="30" r="3" fill="#fff"/><circle cx="0" cy="0" r="7" fill="${K.red}"/><circle cx="60" cy="0" r="7" fill="${K.red}"/><circle cx="0" cy="60" r="7" fill="${K.red}"/><circle cx="60" cy="60" r="7" fill="${K.red}"/><rect width="60" height="60" fill="none" stroke="#c9d3df" stroke-width="1"/>`,
  },
};
