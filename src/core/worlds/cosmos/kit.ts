import type { Kit } from "../types";

/** Cosmos: the motifs drawn into this world's CSS variables (themeKit.ts). */
const C = { violet: "#9b7bff", pink: "#ff7ac8", ice: "#7fe6ff" };
export const kit: Kit = {
  band: {
    w: 120,
    h: 20,
    body: `<path d="M4 14 L24 6 L46 12 L62 4 L86 14 L104 8 L120 12" stroke="${C.violet}" stroke-width=".8" fill="none" opacity=".8"/>${[
      [4, 14], [24, 6], [46, 12], [62, 4], [86, 14], [104, 8],
    ].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 3 ? 2.4 : 1.4}" fill="#fff"/>`).join("")}<circle cx="62" cy="4" r="5" fill="${C.ice}" opacity=".25"/>`,
  },
  track: { w: 16, h: 10, body: `<rect width="16" height="10" rx="5" fill="#141238"/><path d="M0 5 H9" stroke="${C.violet}" stroke-width="1.4" stroke-dasharray="3 2"/><circle cx="13" cy="5" r="1" fill="#fff"/>` },
  thumb: {
    w: 36,
    h: 36,
    body: `<defs><radialGradient id="p" cx=".35" cy=".35"><stop offset="0" stop-color="#e6dcff"/><stop offset="1" stop-color="#4b33a8"/></radialGradient></defs><circle cx="18" cy="18" r="10" fill="url(#p)"/><ellipse cx="18" cy="18" rx="17" ry="5" fill="none" stroke="${C.pink}" stroke-width="1.6" transform="rotate(-20 18 18)"/>`,
  },
  corner: { w: 40, h: 40, body: `<path d="M2 24 V2 H24" stroke="${C.ice}" stroke-width="1.6" fill="none"/><path d="M2 8 H7 M8 2 V7 M2 14 H5 M14 2 V5" stroke="${C.ice}" stroke-width="1"/><circle cx="10" cy="10" r="1.6" fill="${C.pink}"/>` },
  emblem: {
    w: 40,
    h: 40,
    body: `<circle cx="20" cy="20" r="9" fill="${C.violet}"/><ellipse cx="20" cy="20" rx="18" ry="5" fill="none" stroke="${C.pink}" stroke-width="1.6" transform="rotate(-20 20 20)"/><circle cx="34" cy="8" r="1.3" fill="#fff"/><circle cx="6" cy="32" r="1" fill="#fff"/>`,
  },
  counter: { w: 24, h: 24, body: `<rect width="24" height="24" fill="#0c0b26"/><path d="M0 0 H24 M0 0 V24" stroke="${C.violet}" stroke-opacity=".3"/>` },
  wall: {
    w: 120,
    h: 120,
    body: `<rect width="120" height="120" fill="#06061a"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 47) % 120}" cy="${(i * 71) % 120}" r="${(i % 4) * 0.35 + 0.4}" fill="#fff" opacity="${0.4 + (i % 3) * 0.2}"/>`).join("")}`,
  },
};
