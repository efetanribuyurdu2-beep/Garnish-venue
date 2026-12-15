import type { Kit } from "../types";

/** Jazz (piano · vinyl · mahogany & brass): the motifs drawn into this world's CSS variables (themeKit.ts). */
const J = { gold: "#d9b25f", ivory: "#f3e7c9", ink: "#0b0a08" };
export const kit: Kit = {
  band: {
    w: 49,
    h: 20,
    body: `<rect width="49" height="20" fill="${J.ink}"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${i * 7 + 0.5}" y="1" width="6" height="18" rx="1" fill="${J.ivory}"/>`).join("")}${[1, 2, 4, 5, 6].map((i) => `<rect x="${i * 7 - 2}" y="1" width="4" height="11" fill="${J.ink}"/>`).join("")}<rect width="49" height="1" fill="${J.gold}"/><rect y="19" width="49" height="1" fill="${J.gold}"/>`,
  },
  track: { w: 10, h: 10, body: `<rect width="10" height="10" rx="5" fill="#7a5a22"/><rect y="2" width="10" height="3" fill="${J.gold}"/><rect y="2" width="10" height="1" fill="#fff3c9" opacity=".7"/>` },
  thumb: {
    w: 36,
    h: 36,
    body: `<circle cx="18" cy="18" r="16" fill="#111"/>${[13, 11, 9].map((r) => `<circle cx="18" cy="18" r="${r}" fill="none" stroke="#2c2c2c" stroke-width=".8"/>`).join("")}<circle cx="18" cy="18" r="5.5" fill="${J.gold}"/><circle cx="18" cy="18" r="1.2" fill="#111"/><path d="M8 10 A13 13 0 0 1 16 5" stroke="#fff" stroke-opacity=".3" fill="none"/>`,
  },
  corner: {
    w: 40,
    h: 40,
    body: `<path d="M2 38 V16 H8 V8 H16 V2 H38" stroke="${J.gold}" stroke-width="1.6" fill="none"/><path d="M7 38 V21 H13 V13 H21 V7 H38" stroke="${J.gold}" stroke-width=".7" fill="none"/><path d="M2 2 L12 12 M2 7 L9 12 M7 2 L12 9" stroke="${J.gold}" stroke-width=".7"/>`,
  },
  emblem: { w: 40, h: 40, body: `<circle cx="20" cy="20" r="17" fill="#111" stroke="${J.gold}"/>${[14, 11].map((r) => `<circle cx="20" cy="20" r="${r}" fill="none" stroke="#333"/>`).join("")}<circle cx="20" cy="20" r="6" fill="${J.gold}"/><circle cx="20" cy="20" r="1.3" fill="#111"/>` },
  counter: {
    w: 160,
    h: 40,
    body: `<rect width="160" height="40" fill="#4a2316"/><path d="M0 9 C50 6 100 12 160 8 M0 20 C40 23 120 17 160 21 M0 31 C60 29 100 34 160 30" stroke="#2b130b" stroke-width="1.4" fill="none" opacity=".8"/><path d="M0 14 C70 16 90 12 160 15" stroke="#6b3420" fill="none"/>`,
  },
  wall: {
    w: 80,
    h: 40,
    body: `<rect width="80" height="40" fill="#120d08"/><g fill="none" stroke="${J.gold}" stroke-opacity=".35"><path d="M0 40 A40 40 0 0 1 80 40"/><path d="M12 40 A28 28 0 0 1 68 40"/><path d="M24 40 A16 16 0 0 1 56 40"/><path d="M40 40 V0 M40 40 L12 12 M40 40 L68 12"/></g>`,
  },
};
