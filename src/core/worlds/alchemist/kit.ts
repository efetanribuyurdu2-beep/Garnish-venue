import type { Kit } from "../types";

/** Alchemist: the motifs drawn into this world's CSS variables (themeKit.ts). */
const A = { brass: "#c39245", verd: "#5f9470", parch: "#e6d9bd" };
export const kit: Kit = {
  band: {
    w: 96,
    h: 20,
    body: `<path d="M0 10 H96" stroke="${A.brass}" stroke-width=".8"/><g fill="#12100b" stroke="${A.brass}" stroke-width="1.2"><circle cx="12" cy="10" r="6"/><path d="M36 4 A6 6 0 1 0 36 16 A4.5 4.5 0 1 1 36 4Z"/><path d="M60 4 L66 15 L54 15Z"/><path d="M84 16 L90 5 L78 5Z M80 9 H88"/></g><circle cx="12" cy="10" r="1.4" fill="${A.brass}"/>`,
  },
  track: { w: 10, h: 12, body: `<rect width="10" height="12" fill="#2a2418"/><path d="M0.5 0 V8 M5.5 0 V4" stroke="${A.brass}" stroke-width="1"/>` },
  thumb: {
    w: 34,
    h: 36,
    body: `<path d="M13 2 H21 V12 C29 15 31 20 31 24 C31 31 25 34 17 34 C9 34 3 31 3 24 C3 20 5 15 13 12Z" fill="#e8e2cf" fill-opacity=".25" stroke="${A.brass}" stroke-width="1.6"/><path d="M4 24 C4 30 10 33 17 33 C24 33 30 30 30 24Z" fill="${A.verd}"/><circle cx="12" cy="27" r="1.5" fill="#fff" opacity=".6"/><circle cx="20" cy="29" r="1" fill="#fff" opacity=".6"/>`,
  },
  corner: {
    w: 40,
    h: 40,
    body: `<path d="M2 38 C2 18 18 2 38 2" stroke="${A.brass}" stroke-width="1.4" fill="none"/><path d="M8 38 C8 22 22 8 38 8" stroke="${A.brass}" stroke-width=".6" fill="none"/><path d="M12 12 c6 -1 7 6 1 6 c-4 0 -4 -4 -1 -4" stroke="${A.brass}" fill="none"/><circle cx="4" cy="4" r="2" fill="${A.brass}"/>`,
  },
  emblem: {
    w: 40,
    h: 40,
    body: `<g fill="none" stroke="${A.brass}" stroke-width="1.6"><circle cx="20" cy="18" r="6"/><path d="M14 8 A6 6 0 0 0 26 8"/><path d="M20 24 V36 M15 31 H25"/></g>`,
  },
  counter: { w: 160, h: 40, body: `<rect width="160" height="40" fill="#5a3d1f"/><path d="M0 10 C40 8 120 13 160 10 M0 22 C60 24 90 19 160 23 M0 33 C40 31 110 36 160 32" stroke="#3b2612" stroke-width="1.2" fill="none"/>` },
  wall: { w: 80, h: 40, body: `<rect width="80" height="40" fill="#1d1710"/><path d="M0 39 H80" stroke="#3b2c19" stroke-width="2"/><path d="M40 0 V40" stroke="#2a2016" stroke-width="1"/>` },
};
