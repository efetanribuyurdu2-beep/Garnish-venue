import type { Kit } from "../types";

/** Tiki: the motifs drawn into this world's CSS variables (themeKit.ts). */
const T = { tapa: "#e9d8b4", bark: "#3a2210", hib: "#e2574c", tan: "#c9a25a", leaf: "#2a6b45" };
const hibiscus = (cx: number, cy: number, r: number) =>
  [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${cx}" cy="${cy - r * 0.55}" rx="${r * 0.42}" ry="${r * 0.55}" fill="${T.hib}" transform="rotate(${a} ${cx} ${cy})"/>`).join("") +
  `<circle cx="${cx}" cy="${cy}" r="${r * 0.25}" fill="#9b1b30"/><path d="M${cx} ${cy} L${cx + r * 0.7} ${cy - r * 0.7}" stroke="#f3d36b" stroke-width="${r * 0.12}" stroke-linecap="round"/>`;
export const kit: Kit = {
  band: {
    w: 32,
    h: 20,
    body: `<rect width="32" height="20" fill="${T.tapa}"/><path d="M0 0 L8 7 L16 0Z M16 0 L24 7 L32 0Z" fill="${T.bark}"/><path d="M0 20 L8 13 L16 20Z M16 20 L24 13 L32 20Z" fill="${T.bark}"/><circle cx="8" cy="10" r="1.5" fill="${T.bark}"/><circle cx="24" cy="10" r="1.5" fill="${T.bark}"/><path d="M14 10 H18" stroke="${T.hib}" stroke-width="2"/>`,
  },
  track: { w: 30, h: 12, body: `<rect width="30" height="12" rx="3" fill="${T.tan}"/><rect width="30" height="3" fill="#e3c17d"/><rect x="26" width="2.5" height="12" fill="#8a6a2f"/><path d="M10 0 L14 12 M13 0 L17 12" stroke="${T.bark}" stroke-width=".8"/>` },
  thumb: { w: 36, h: 36, body: hibiscus(18, 18, 15) },
  corner: {
    w: 40,
    h: 40,
    body: `<rect x="2" y="2" width="6" height="36" rx="3" fill="${T.tan}"/><rect x="2" y="2" width="36" height="6" rx="3" fill="${T.tan}"/><path d="M2 20 H8 M20 2 V8" stroke="#8a6a2f" stroke-width="1.4"/><path d="M1 1 L9 9 M9 1 L1 9" stroke="${T.bark}" stroke-width="1.6"/>`,
  },
  emblem: { w: 40, h: 40, body: hibiscus(20, 20, 16) },
  counter: {
    w: 24,
    h: 60,
    body: `<rect width="24" height="60" fill="#7a5a2a"/><rect x="1" width="10" height="60" rx="5" fill="${T.tan}"/><rect x="13" width="10" height="60" rx="5" fill="#b8914c"/><path d="M1 22 H11 M13 40 H23" stroke="#6b4a1f" stroke-width="2"/><rect x="3" width="2" height="60" fill="#e3c17d" opacity=".6"/>`,
  },
  wall: {
    w: 60,
    h: 60,
    body: `<rect width="60" height="60" fill="#0f2318"/><path d="M0 60 C10 40 25 30 60 25 C35 38 20 48 0 60Z" fill="${T.leaf}" opacity=".6"/><path d="M0 60 C14 46 30 34 60 25" stroke="#0c1a14" fill="none"/>`,
  },
};
