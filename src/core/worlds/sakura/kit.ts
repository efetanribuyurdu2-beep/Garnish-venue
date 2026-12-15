import type { Kit } from "../types";

/** Sakura (seigaiha · kumiko · kintsugi): the motifs drawn into this world's CSS variables (themeKit.ts). */
const S = { pink: "#f2a7bb", ver: "#c8102e", ink: "#170f13", gold: "#d4af37", wood: "#c9a27a", bamboo: "#7d9a4a" };
const scale = (cx: number, cy: number) =>
  [19, 14, 9, 4].map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${S.ink}" stroke="${i % 2 ? S.pink : "#8fa3c8"}" stroke-opacity=".7" stroke-width="1.1"/>`).join("");
const blossom = (cx: number, cy: number, r: number) =>
  [0, 72, 144, 216, 288]
    .map((a) => `<path transform="translate(${cx} ${cy}) rotate(${a}) scale(${r / 10})" d="M0 0 C-5 -3 -6 -9 -2.5 -11 L0 -9 L2.5 -11 C6 -9 5 -3 0 0Z" fill="${S.pink}"/>`)
    .join("") + `<circle cx="${cx}" cy="${cy}" r="${r * 0.22}" fill="${S.ver}"/>`;

export const kit: Kit = {
  band: { w: 40, h: 20, body: `<rect width="40" height="20" fill="${S.ink}"/>${scale(0, 10)}${scale(40, 10)}${scale(20, 20)}` },
  track: { w: 40, h: 12, body: `<rect width="40" height="12" rx="2" fill="${S.bamboo}"/><rect width="40" height="4" fill="#9bb764" opacity=".7"/><rect x="36" width="3" height="12" fill="#4f6a2b"/><rect x="35" y="0" width="1" height="12" fill="#b6cf7f"/>` },
  thumb: { w: 34, h: 34, body: `<rect x="3" y="3" width="28" height="28" rx="5" fill="${S.ver}"/>${blossom(17, 17, 11)}` },
  corner: {
    w: 40,
    h: 40,
    body: `<path d="M3 37 V3 H37" stroke="${S.wood}" stroke-width="3" fill="none"/><path d="M9 37 V9 H37" stroke="${S.wood}" stroke-width="1" fill="none"/><path d="M3 9 L9 3 M3 15 L15 3" stroke="${S.wood}" stroke-width="1"/><path d="M9 20 L15 18 L17 24 L24 22 L27 29 L34 28" stroke="${S.gold}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  },
  emblem: { w: 40, h: 40, body: `<rect x="5" y="5" width="30" height="30" rx="6" fill="${S.ver}"/><rect x="8" y="8" width="24" height="24" rx="4" fill="none" stroke="#f7eef0" stroke-width="1"/>${blossom(20, 20, 9)}` },
  counter: {
    w: 160,
    h: 40,
    body: `<rect width="160" height="40" fill="#d9b88f"/><path d="M0 8 C40 5 80 11 160 7 M0 17 C50 20 100 14 160 18 M0 27 C30 25 90 31 160 26 M0 35 C60 37 110 33 160 36" stroke="#b8925f" stroke-width="1" fill="none" opacity=".7"/><ellipse cx="110" cy="20" rx="7" ry="3" fill="none" stroke="#a9804f" stroke-width=".8"/>`,
  },
  wall: {
    w: 60,
    h: 80,
    body: `<rect width="60" height="80" fill="#f4ecdc"/><path d="M0 0 H60 V80 H0Z M30 0 V80 M0 26 H60 M0 53 H60" stroke="#5b3d24" stroke-width="2.4" fill="none"/><path d="M30 26 L36 32 M30 26 L24 32" stroke="#5b3d24" stroke-width="1"/>`,
  },
};
