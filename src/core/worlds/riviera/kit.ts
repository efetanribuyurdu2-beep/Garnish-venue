import type { Kit } from "../types";

/** Riviera (meander · vine · lemon · majolica · cellar vault): the motifs drawn into this world's CSS variables (themeKit.ts). */
const R = { gold: "#e3b341", olive: "#7d8f3a", leaf: "#5e7a2e", grape: "#5a2a5f", terra: "#b8603a", cream: "#f2e6cc", cobalt: "#2a4f8a", cellar: "#1f1610" };
const grapes = (cx: number, cy: number, r: number) =>
  [
    [0, 0], [-2, 0], [2, 0], [-1, 1.7], [1, 1.7], [0, 3.4], [-3, -1.7], [-1, -1.7], [1, -1.7], [3, -1.7],
  ]
    .map(([x, y]) => `<circle cx="${cx + x * r}" cy="${cy + y * r}" r="${r * 1.05}" fill="${R.grape}"/><circle cx="${cx + x * r - r * 0.35}" cy="${cy + y * r - r * 0.35}" r="${r * 0.3}" fill="#fff" opacity=".35"/>`)
    .join("");
const vineLeaf = (cx: number, cy: number, s: number, rot = 0, fill = R.leaf) =>
  `<path transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s})" d="M0 8 C-3 6 -9 6 -10 1 C-8 0 -9 -4 -6 -5 C-5 -8 -2 -8 0 -10 C2 -8 5 -8 6 -5 C9 -4 8 0 10 1 C9 6 3 6 0 8Z" fill="${fill}"/>`;
const meander = (units: number) =>
  Array.from({ length: units }, (_, u) => {
    const x = u * 20;
    return `M${x} 16 H${x + 16} V4 H${x + 6} V12 H${x + 11} V8 M${x + 16} 16 H${x + 20}`;
  }).join(" ");
export const kit: Kit = {
  band: {
    w: 40,
    h: 20,
    body: `<path d="M0 1 H40 M0 19 H40" stroke="${R.gold}" stroke-width=".7" stroke-opacity=".7"/><path d="${meander(2)}" stroke="${R.gold}" stroke-width="1.5" fill="none" stroke-linejoin="miter"/>`,
  },
  track: { w: 14, h: 10, body: `<rect width="14" height="10" rx="2" fill="${R.terra}"/><rect width="14" height="2.5" fill="#d98a5e" opacity=".8"/><rect x="13" width="1" height="10" fill="${R.cream}" opacity=".45"/>` },
  thumb: {
    w: 36,
    h: 34,
    body: `<path d="M24 8 C28 2 34 3 34 3 C33 8 28 11 24 10Z" fill="${R.leaf}"/><path d="M24 9 L30 5" stroke="#3f5a1e" stroke-width=".6"/><g transform="rotate(-20 17 19)"><ellipse cx="17" cy="19" rx="13.5" ry="10" fill="#f2c94c"/><ellipse cx="3.6" cy="19" rx="2.4" ry="2" fill="#e8b830"/><ellipse cx="30.4" cy="19" rx="2.4" ry="2" fill="#e8b830"/><ellipse cx="13" cy="15" rx="6" ry="3" fill="#fff" opacity=".35"/></g>`,
  },
  corner: {
    w: 40,
    h: 40,
    body: `<path d="M3 38 C3 18 16 4 38 3" stroke="${R.olive}" stroke-width="1.6" fill="none"/><path d="M15 10 c4 -4 8 0 5 2.5 c-2 1.5 -4 -0.5 -2 -2" stroke="${R.olive}" stroke-width=".8" fill="none"/>${vineLeaf(25, 8, 0.75, 20)}${grapes(9, 21, 1.5)}<path d="M9 16 V12" stroke="${R.olive}" stroke-width="1"/>`,
  },
  emblem: { w: 40, h: 40, body: `${vineLeaf(24, 8, 0.8, 25)}<path d="M20 6 V12" stroke="${R.olive}" stroke-width="1.6"/>${grapes(20, 20, 2.6)}` },
  counter: {
    w: 60,
    h: 60,
    body: `<rect width="60" height="60" fill="${R.cream}"/><rect x="2" y="2" width="56" height="56" fill="none" stroke="${R.cobalt}" stroke-width="1.6"/>${[
      [0, 0], [60, 0], [0, 60], [60, 60],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${R.gold}"/><circle cx="${x}" cy="${y}" r="6" fill="${R.cobalt}"/>`)
      .join("")}${[0, 45, 90, 135, 180, 225, 270, 315]
      .map((a) => `<path transform="translate(30 30) rotate(${a})" d="M0 -3 C-4 -8 -3 -14 0 -17 C3 -14 4 -8 0 -3Z" fill="${a % 90 ? R.olive : R.cobalt}"/>`)
      .join("")}<circle cx="30" cy="30" r="4.4" fill="${R.gold}"/><circle cx="30" cy="30" r="1.8" fill="${R.terra}"/>`,
  },
  wall: {
    w: 80,
    h: 60,
    body: `<rect width="80" height="60" fill="${R.cellar}"/>${Array.from({ length: 6 }, (_, r) => {
      const y = r * 10;
      const off = r % 2 ? 10 : 0;
      return `<path d="M0 ${y} H80" stroke="#0e0906" stroke-width="1.4"/>${[0, 20, 40, 60, 80].map((x) => `<path d="M${x + off} ${y} V${y + 10}" stroke="#0e0906" stroke-width="1.4"/>`).join("")}<rect x="${off + 2}" y="${y + 2}" width="16" height="2" fill="#2e2118"/><rect x="${off + 42}" y="${y + 2}" width="16" height="2" fill="#2e2118"/>`;
    }).join("")}`,
  },
};
