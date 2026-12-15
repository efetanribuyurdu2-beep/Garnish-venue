import type { Kit } from "../types";

/** Maison (black marble · gold · deco): the motifs drawn into this world's CSS variables (themeKit.ts). */
const M = { gold: "#c9a961" };
export const kit: Kit = {
  band: {
    w: 40,
    h: 20,
    body: `<g fill="none" stroke="${M.gold}" stroke-width=".9"><path d="M0 20 A20 20 0 0 1 40 20"/><path d="M6 20 A14 14 0 0 1 34 20"/><path d="M12 20 A8 8 0 0 1 28 20"/><path d="M20 20 V0 M20 20 L6 6 M20 20 L34 6"/></g>`,
  },
  track: { w: 10, h: 8, body: `<rect width="10" height="8" fill="#141312"/><path d="M0 2.5 H10 M0 5.5 H10" stroke="${M.gold}" stroke-width=".9"/>` },
  thumb: {
    w: 30,
    h: 34,
    body: `<path d="M15 1 L29 17 L15 33 L1 17Z" fill="${M.gold}"/><path d="M15 1 L22 17 L15 33 L8 17Z" fill="#f3e3b3" opacity=".55"/><path d="M1 17 H29" stroke="#8a6a2f" stroke-width=".8"/>`,
  },
  corner: {
    w: 40,
    h: 40,
    body: `<path d="M2 38 V12 H12 V2 H38" stroke="${M.gold}" stroke-width="1.3" fill="none"/><path d="M6 38 V16 H16 V6 H38" stroke="${M.gold}" stroke-width=".6" fill="none"/><path d="M2 2 L8 2 L2 8Z" fill="${M.gold}"/>`,
  },
  emblem: { w: 40, h: 40, body: `<circle cx="20" cy="20" r="17" fill="none" stroke="${M.gold}"/><path d="M20 7 L30 20 L20 33 L10 20Z" fill="${M.gold}"/><path d="M20 7 L24 20 L20 33 L16 20Z" fill="#f3e3b3" opacity=".5"/>` },
  counter: {
    w: 220,
    h: 60,
    body: `<rect width="220" height="60" fill="#151413"/><path d="M0 14 C40 8 70 30 120 22 C160 16 190 34 220 28" stroke="${M.gold}" stroke-opacity=".45" stroke-width="1" fill="none"/><path d="M0 44 C30 50 80 36 130 46 C170 54 200 40 220 46" stroke="#8a857c" stroke-opacity=".5" stroke-width=".8" fill="none"/><path d="M60 0 C70 18 64 34 80 60" stroke="#8a857c" stroke-opacity=".3" stroke-width=".6" fill="none"/>`,
  },
  wall: {
    w: 80,
    h: 80,
    body: `<rect width="80" height="80" fill="#0e0d0c"/><g fill="none" stroke="${M.gold}" stroke-opacity=".3"><path d="M10 80 V30 A30 30 0 0 1 70 30 V80"/><path d="M18 80 V32 A22 22 0 0 1 62 32 V80"/></g>`,
  },
};
