import type { Glass, Ice, Method, WorldId } from "../types";

/**
 * Realistic glassware. Each world has its own glass craft:
 *  maison – cut crystal with a gilded rim       anatolia – Paşabahçe crystal, gold rim, çini band
 *  sakura – Edo kiriko (coloured overlay, cut)  jazz – Art Deco etching with gold rim
 *  cosmos – iridescent glass, glowing drink     alchemist – laboratory glass with graduations
 *  tiki – heavy glass wrapped in bamboo        boreal – frost-etched glass, snow crystals
 *  riviera – engraved vine with a gilded grape cluster
 */
interface Shape {
  bowl: string; // closed silhouette of the vessel
  liquid: string;
  stem?: string;
  foot?: [number, number, number]; // cx, cy, rx
  base?: [number, number, number, number]; // thick tumbler base x, y, w, h
  top: number;
  bottom: number;
  rim: [number, number, number];
  band: [number, number]; // y range for decoration
}

const SHAPES: Record<Glass, Shape> = {
  coupe: { bowl: "M18 42 C18 74 34 92 60 93 C86 92 102 74 102 42 Z", liquid: "M21 50 H99 C97 76 82 88 60 89 C38 88 23 76 21 50 Z", stem: "M58 93 C58 110 58.6 126 57 140 H63 C61.4 126 62 110 62 93 Z", foot: [60, 142, 23], top: 50, bottom: 89, rim: [60, 42, 42], band: [62, 70] },
  martini: { bowl: "M12 34 H108 L62 92 H58 Z", liquid: "M23 44 H97 L61 88 H59 Z", stem: "M58 92 V140 H62 V92 Z", foot: [60, 142, 23], top: 44, bottom: 88, rim: [60, 34, 48], band: [52, 58] },
  nicknora: { bowl: "M30 24 C28 72 42 92 60 92 C78 92 92 72 90 24 Z", liquid: "M32 42 H88 C88 74 76 88 60 88 C44 88 32 74 32 42 Z", stem: "M58 92 C58 112 58.6 128 57 140 H63 C61.4 128 62 112 62 92 Z", foot: [60, 142, 21], top: 42, bottom: 88, rim: [60, 24, 30], band: [56, 64] },
  rocks: { bowl: "M22 62 H98 L95 146 H25 Z", liquid: "M25 80 H95 L93.4 132 H26.6 Z", base: [25, 132, 70, 14], top: 80, bottom: 132, rim: [60, 62, 38], band: [66, 76] },
  highball: { bowl: "M33 10 H87 L85 148 H35 Z", liquid: "M35.4 30 H84.6 L83.4 136 H36.6 Z", base: [35, 136, 50, 12], top: 30, bottom: 136, rim: [60, 10, 27], band: [16, 26] },
  flute: { bowl: "M43 8 C41 54 45 84 60 88 C75 84 79 54 77 8 Z", liquid: "M44.4 24 H75.6 C76.4 56 72 80 60 84 C48 80 43.6 56 44.4 24 Z", stem: "M58.5 88 V140 H61.5 V88 Z", foot: [60, 142, 19], top: 24, bottom: 84, rim: [60, 8, 17], band: [12, 18] },
  wine: { bowl: "M26 22 C24 76 42 98 60 98 C78 98 96 76 94 22 Z", liquid: "M27.4 52 H92.6 C91 82 76 94 60 94 C44 94 29 82 27.4 52 Z", stem: "M58 98 V140 H62 V98 Z", foot: [60, 142, 23], top: 52, bottom: 94, rim: [60, 22, 34], band: [30, 38] },
  mug: { bowl: "M26 46 H94 L91 146 H29 Z", liquid: "M28 52 H92 L90 144 H30 Z", top: 52, bottom: 144, rim: [60, 46, 34], band: [60, 66] },
  tiki: { bowl: "M28 24 H92 L86 148 H34 Z", liquid: "M30 30 H90 L85 146 H35 Z", top: 30, bottom: 146, rim: [60, 24, 32], band: [36, 42] },
  // ── world vessels
  istikan: { bowl: "M42 48 C40 68 52 82 52 92 C52 104 40 118 44 140 H76 C80 118 68 104 68 92 C68 82 80 68 78 48 Z", liquid: "M43.6 60 H76.4 C76 74 66.6 84 66.6 92 C66.6 104 77.6 118 74.4 136 H45.6 C42.4 118 53.4 104 53.4 92 C53.4 84 44 74 43.6 60 Z", top: 60, bottom: 136, rim: [60, 48, 18], band: [52, 58] },
  raki: { bowl: "M45 20 H75 L73 148 H47 Z", liquid: "M47 38 H73 L71.6 136 H48.4 Z", base: [47, 136, 26, 12], top: 38, bottom: 136, rim: [60, 20, 15], band: [26, 32] },
  orb: { bowl: "M50 46 C30 52 20 70 20 92 C20 114 38 132 60 132 C82 132 100 114 100 92 C100 70 90 52 70 46 Z", liquid: "M24 92 H96 C96 112 80 128 60 128 C40 128 24 112 24 92 Z", stem: "M58 132 V140 H62 V132 Z", foot: [60, 142, 20], top: 92, bottom: 128, rim: [60, 46, 10], band: [60, 66] },
  beaker: { bowl: "M30 36 H90 V138 Q90 146 82 146 H38 Q30 146 30 138 Z", liquid: "M32 72 H88 V138 Q88 144 82 144 H38 Q32 144 32 138 Z", top: 72, bottom: 144, rim: [60, 36, 30], band: [44, 50] },
  flask: { bowl: "M52 16 H68 V60 C86 66 96 82 96 100 C96 124 80 142 60 142 C40 142 24 124 24 100 C24 82 34 66 52 60 Z", liquid: "M26 96 H94 C94 120 78 138 60 138 C42 138 26 120 26 96 Z", top: 96, bottom: 138, rim: [60, 16, 8], band: [30, 36] },
  fincan: { bowl: "M32 70 H88 C88 100 78 112 60 112 C42 112 32 100 32 70 Z", liquid: "M32 70 H88 C88 100 78 112 60 112 C42 112 32 100 32 70 Z", top: 71, bottom: 110, rim: [60, 70, 28], band: [78, 86] },
  ochoko: { bowl: "M30 100 H90 C90 122 78 134 60 134 C42 134 30 122 30 100 Z", liquid: "M30 100 H90 C90 122 78 134 60 134 C42 134 30 122 30 100 Z", top: 101, bottom: 132, rim: [60, 100, 30], band: [108, 114] },
  masu: { bowl: "M30 76 H90 V140 H30 Z", liquid: "M36 74 L46 67 H98 L88 74 Z", top: 70, bottom: 140, rim: [67, 70, 34], band: [96, 104] },
  teacup: { bowl: "M26 82 H94 C92 110 80 122 60 122 C40 122 28 110 26 82 Z", liquid: "M26 82 H94 C92 110 80 122 60 122 C40 122 28 110 26 82 Z", top: 83, bottom: 120, rim: [60, 82, 34], band: [90, 96] },
  coconut: { bowl: "M22 86 H98 C98 116 82 138 60 138 C38 138 22 116 22 86 Z", liquid: "M22 86 H98 C98 116 82 138 60 138 C38 138 22 116 22 86 Z", top: 86, bottom: 136, rim: [60, 86, 38], band: [96, 100] },
  pineapple: { bowl: "M30 66 C30 58 90 58 90 66 V122 C90 142 30 142 30 122 Z", liquid: "M30 66 C30 58 90 58 90 66 V122 C90 142 30 142 30 122 Z", top: 64, bottom: 140, rim: [60, 64, 30], band: [0, 0] },
  ryumka: { bowl: "M42 52 C40 76 48 92 60 94 C72 92 80 76 78 52 Z", liquid: "M43.4 62 H76.6 C76 80 69 90 60 91 C51 90 44 80 43.4 62 Z", stem: "M58.4 94 C58.4 112 58.8 126 57.6 139 H62.4 C61.2 126 61.6 112 61.6 94 Z", foot: [60, 141, 17], top: 62, bottom: 91, rim: [60, 52, 18], band: [68, 74] },
  iceglass: { bowl: "M28 66 H92 L88 146 H32 Z", liquid: "M38 82 H82 L80 134 H40 Z", top: 82, bottom: 134, rim: [60, 66, 32], band: [72, 78] },
  kuksa: { bowl: "M28 84 H92 C92 112 80 130 60 130 C40 130 28 112 28 84 Z", liquid: "M28 84 H92 C92 112 80 130 60 130 C40 130 28 112 28 84 Z", top: 85, bottom: 128, rim: [60, 84, 32], band: [92, 98] },
  kylix: { bowl: "M14 100 H106 C104 116 84 124 60 124 C36 124 16 116 14 100 Z", liquid: "M14 100 H106 C104 116 84 124 60 124 C36 124 16 116 14 100 Z", top: 101, bottom: 122, rim: [60, 100, 46], band: [106, 112] },
  terracotta: { bowl: "M34 72 H86 L82 140 Q82 145 77 145 H43 Q38 145 38 140 Z", liquid: "M34 72 H86 L82 140 Q82 145 77 145 H43 Q38 145 38 140 Z", top: 73, bottom: 143, rim: [60, 72, 26], band: [90, 98] },
  // ── hot drinks: a footed glass mug with a handle (Irish coffee glass)
  toddy: { bowl: "M35 34 C34 72 37 100 45 109 Q60 117 75 109 C83 100 86 72 85 34 Z", liquid: "M36.2 48 H83.8 C83.6 76 81 99 74 106 Q60 113 46 106 C39 99 36.4 76 36.2 48 Z", stem: "M55.5 113 C56.5 121 56.5 127 53.5 136 H66.5 C63.5 127 63.5 121 64.5 113 Z", foot: [60, 138, 22], top: 48, bottom: 110, rim: [60, 34, 25], band: [58, 66] },
};

/** Rim and liquid top of a vessel, in its 120×160 drawing units (for the Atelier's pour). */
export const glassGeometry = (g: Glass) => ({ rimX: SHAPES[g].rim[0], rimY: SHAPES[g].rim[1], rimW: SHAPES[g].rim[2], top: SHAPES[g].top });

const OPAQUE_VESSELS = new Set<Glass>(["fincan", "ochoko", "masu", "teacup", "coconut", "pineapple", "kuksa", "kylix", "terracotta"]);

/** Porcelain, ceramic, wood and fruit vessels: only the drink's surface shows. */
function SolidVessel({ glass, color, empty, uid }: { glass: Glass; color: string; empty: boolean; uid: string }) {
  const surface = (cx: number, cy: number, rx: number, ry: number) =>
    !empty && (
      <g>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={color} />
        <ellipse cx={cx - rx * 0.25} cy={cy - ry * 0.25} rx={rx * 0.45} ry={ry * 0.35} fill="#fff" opacity=".22" />
      </g>
    );
  switch (glass) {
    case "fincan":
      return (
        <g>
          <ellipse cx="60" cy="136" rx="42" ry="8" fill="#f7f4ee" />
          <ellipse cx="60" cy="136" rx="42" ry="8" fill="none" stroke="#d9a521" strokeWidth="1.2" />
          <ellipse cx="60" cy="135" rx="30" ry="5" fill="none" stroke="#1d3f8f" strokeWidth="1.4" />
          {/* brass zarf */}
          <path d="M48 116 L44 132 H76 L72 116 Z" fill={`url(#brass${uid})`} />
          <path d="M34 86 C36 108 46 118 60 118 C74 118 84 108 86 86 Z" fill={`url(#brass${uid})`} />
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} transform={`translate(${40 + i * 6.6} ${100 + Math.abs(3 - i) * -1.6})`} d="M0 -4 C1.6 -2 2.4 0 0 2.6 C-2.4 0 -1.6 -2 0 -4Z" fill="#3a2410" opacity=".55" />
          ))}
          <path d="M36 92 H84" stroke="#fff3c9" strokeOpacity=".7" strokeWidth=".8" />
          <path d="M86 90 C102 88 104 110 84 110" stroke={`url(#brass${uid})`} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          {/* porcelain cup */}
          <path d="M32 70 H88 C88 82 87 88 85 92 H35 C33 88 32 82 32 70 Z" fill="#fbf9f4" />
          <path d="M33 76 H87" stroke="#1d3f8f" strokeWidth="2.2" />
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx={37 + i * 5.8} cy="82" r="1.4" fill={i % 2 ? "#c8323c" : "#2fb7b0"} />
          ))}
          <path d="M34 72 C34 84 35 88 37 91" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".8" />
          {surface(60, 71, 27, 4)}
          {!empty && <ellipse cx="60" cy="71" rx="22" ry="3" fill="none" stroke="#c9a27a" strokeWidth="1.4" opacity=".7" />}
          <ellipse cx="60" cy="70" rx="28" ry="4.4" fill="none" stroke="#d9a521" strokeWidth="1.2" />
        </g>
      );
    case "ochoko":
      return (
        <g>
          <rect x="46" y="132" width="28" height="7" rx="2" fill="#d9d2c2" />
          <path d="M30 100 H90 C90 122 78 134 60 134 C42 134 30 122 30 100 Z" fill="#f2efe6" />
          <path d="M33 112 C42 120 50 116 56 124 C62 118 72 122 87 112 C84 126 74 134 60 134 C46 134 36 126 33 112 Z" fill="#1f3a6b" />
          <path d="M33 104 C33 116 38 124 44 129" stroke="#fff" strokeWidth="1.8" fill="none" opacity=".8" />
          {surface(60, 101, 28, 4)}
          {!empty && (
            <g fill="none" stroke="#1f3a8f" opacity=".45">
              <ellipse cx="60" cy="101.4" rx="12" ry="1.8" strokeWidth="1.6" />
              <ellipse cx="60" cy="101.4" rx="5" ry=".8" strokeWidth="1.6" />
            </g>
          )}
          <ellipse cx="60" cy="100" rx="30" ry="4.4" fill="none" stroke="#1f3a6b" strokeWidth="1.4" />
        </g>
      );
    case "masu":
      return (
        <g>
          <path d="M90 76 L104 64 V128 L90 140 Z" fill="#c09a6a" />
          <path d="M30 76 H90 V140 H30 Z" fill="#e3c49a" />
          {[86, 96, 108, 118, 130].map((y, i) => (
            <path key={y} d={`M30 ${y} C50 ${y - 2 + i} 70 ${y + 2} 90 ${y}`} stroke="#b8905f" strokeWidth=".7" fill="none" />
          ))}
          <path d="M30 76 L44 64 H104 L90 76 Z" fill="#d4b07e" />
          <path d="M36 74 L46 67 H98 L88 74 Z" fill={empty ? "#8a6a42" : color} />
          {!empty && <path d="M40 73 L47 68 H70" stroke="#fff" strokeOpacity=".35" strokeWidth="1" fill="none" />}
          <rect x="50" y="96" width="20" height="20" rx="2" fill="none" stroke="#c8102e" strokeWidth="1.6" />
          <path d="M55 101 H65 M60 101 V112 M55 107 H65" stroke="#c8102e" strokeWidth="1.4" />
          <path d="M30 76 H90 M90 76 V140" stroke="#a8804f" strokeWidth=".8" />
        </g>
      );
    case "teacup":
      return (
        <g>
          <ellipse cx="60" cy="128" rx="46" ry="8" fill="#f7f4ee" />
          <ellipse cx="60" cy="128" rx="46" ry="8" fill="none" stroke="#d9b25f" strokeWidth="1.2" />
          <path d="M93 88 C110 86 110 110 90 110" stroke="#f7f4ee" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M93 88 C110 86 110 110 90 110" stroke="#d9b25f" strokeWidth="1" fill="none" />
          <path d="M26 82 H94 C92 110 80 122 60 122 C40 122 28 110 26 82 Z" fill="#fbf9f4" />
          {[[40, 98], [60, 104], [80, 98]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="4" fill="#e2728d" />
              <circle cx={x - 1} cy={y - 1} r="1.6" fill="#f6b8c8" />
              <path d={`M${x + 4} ${y + 1} q4 0 6 -3 M${x - 4} ${y + 1} q-4 0 -6 -3`} stroke="#4d8f3a" strokeWidth="1.2" fill="none" />
            </g>
          ))}
          <path d="M30 86 C31 100 36 110 44 116" stroke="#fff" strokeWidth="2" fill="none" />
          {surface(60, 83, 33, 4.4)}
          <ellipse cx="60" cy="82" rx="34" ry="4.8" fill="none" stroke="#d9b25f" strokeWidth="1.4" />
        </g>
      );
    case "coconut":
      return (
        <g>
          <path d="M22 86 H98 C98 116 82 138 60 138 C38 138 22 116 22 86 Z" fill="#5a3a1e" />
          {Array.from({ length: 22 }).map((_, i) => (
            <path key={i} d={`M${26 + i * 3.4} ${90 + (i % 3) * 4} q${2 + (i % 2)} ${10 + (i % 4) * 3} ${-1} ${18 + (i % 5) * 3}`} stroke="#3a2410" strokeWidth=".8" fill="none" opacity=".8" />
          ))}
          <path d="M28 92 C30 112 42 128 56 132" stroke="#8a6a42" strokeWidth="2" fill="none" opacity=".7" />
          <ellipse cx="60" cy="86" rx="38" ry="6.4" fill="#f7f2e6" />
          {surface(60, 86, 32, 4.6)}
          <path d="M70 86 L84 40" stroke="#f2a7bb" strokeWidth="2" strokeLinecap="round" />
          <path d="M84 40 L76 30 L98 34 Z" fill="#e2574c" />
          <path d="M84 40 L76 30 L86 28 Z" fill="#f0a04b" />
          <path d="M84 40 L86 28 L98 34 Z" fill="#f2a7bb" />
          <path d="M80 70 L80 44" stroke="#c8a96a" strokeWidth="1" />
        </g>
      );
    case "pineapple":
      return (
        <g>
          <g fill="#3f8f3a">
            <path d="M72 64 L92 18 L80 62 Z" />
            <path d="M66 62 L70 10 L74 62 Z" fill="#4d9a3a" />
            <path d="M56 62 L44 20 L62 60 Z" fill="#2f7a2a" />
            <path d="M80 64 L106 34 L86 66 Z" fill="#3a7a2a" />
          </g>
          <path d="M30 66 C30 58 90 58 90 66 V122 C90 142 30 142 30 122 Z" fill="#e8b83a" />
          <g stroke="#b8862a" strokeWidth="1.1" fill="none" clipPath={`url(#bowl${uid})`}>
            {Array.from({ length: 10 }).map((_, i) => (
              <path key={i} d={`M${20 + i * 10} 62 L${-20 + i * 10} 142 M${-20 + i * 10} 62 L${20 + i * 10} 142`} />
            ))}
          </g>
          {Array.from({ length: 18 }).map((_, i) => (
            <circle key={i} cx={36 + (i % 6) * 10 + (Math.floor(i / 6) % 2) * 5} cy={78 + Math.floor(i / 6) * 20} r="1.4" fill="#6b4a1f" />
          ))}
          <ellipse cx="60" cy="64" rx="30" ry="6" fill="#f8e7a0" />
          {surface(60, 64, 25, 4.4)}
          <path d="M34 70 V124" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "kuksa":
      return (
        <g>
          {/* carved handle with a thumb hole and a leather loop */}
          <path d="M88 86 C104 84 110 98 102 108 C98 112 92 110 90 104 Z" fill="#a8743f" />
          <circle cx="98" cy="96" r="4.2" fill="#2a1a0e" />
          <path d="M104 106 C112 116 108 128 100 126" stroke="#5a3a1e" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M28 84 H92 C92 112 80 130 60 130 C40 130 28 112 28 84 Z" fill="#b8824a" />
          {[0, 1, 2, 3].map((i) => (
            <ellipse key={i} cx={48 + i * 3} cy={106 + i} rx={14 - i * 3} ry={9 - i * 2} fill="none" stroke="#8a5a2e" strokeWidth=".9" opacity=".7" />
          ))}
          <path d="M66 96 C78 100 84 112 78 122" stroke="#8a5a2e" strokeWidth=".8" fill="none" opacity=".7" />
          <path d="M33 92 C35 110 44 122 54 126" stroke="#e8c08a" strokeWidth="2" fill="none" opacity=".55" />
          <ellipse cx="60" cy="84" rx="32" ry="5.4" fill="#d9a86a" />
          {surface(60, 85, 28, 4.2)}
          <ellipse cx="60" cy="84" rx="32" ry="5.4" fill="none" stroke="#7a4a22" strokeWidth="1.2" />
        </g>
      );
    case "kylix":
      return (
        <g>
          {/* stem and foot in black glaze */}
          <path d="M53 122 L55 134 H65 L67 122 Z" fill="#141010" />
          <ellipse cx="60" cy="138" rx="20" ry="4.4" fill="#141010" />
          <ellipse cx="60" cy="137" rx="18" ry="2.4" fill="none" stroke="#c0643a" strokeWidth="1" />
          {/* side handles */}
          <path d="M14 104 C2 98 2 90 12 92" stroke="#141010" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M106 104 C118 98 118 90 108 92" stroke="#141010" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M14 100 H106 C104 116 84 124 60 124 C36 124 16 116 14 100 Z" fill="#141010" />
          {/* red-figure band: meander and a tiny vine */}
          <path d="M20 106 H100 C98 110 94 113 88 115 H32 C26 113 22 110 20 106 Z" fill="#c0643a" />
          <path d={Array.from({ length: 8 }, (_, i) => `M${30 + i * 8} 113 V109 H${35 + i * 8} V111.5 H${32.5 + i * 8}`).join(" ")} stroke="#141010" strokeWidth=".9" fill="none" />
          <path d="M24 102 C28 98 34 99 36 102" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" fill="none" />
          {surface(60, 101, 42, 3.6)}
          <ellipse cx="60" cy="100" rx="46" ry="4.6" fill="none" stroke="#c0643a" strokeWidth="1.2" />
        </g>
      );
    case "terracotta":
      return (
        <g>
          <path d="M34 72 H86 L82 140 Q82 145 77 145 H43 Q38 145 38 140 Z" fill="#b8603a" />
          <path d="M35.6 90 H84.4 L83.8 98 H36.2 Z" fill="#f2e6cc" />
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} transform={`translate(${41 + i * 6.4} 94)`} d="M0 -2.6 C1.4 -1 1.4 1 0 2.6 C-1.4 1 -1.4 -1 0 -2.6Z" fill="#5e7a2e" />
          ))}
          <path d="M37 106 L39 138" stroke="#e8946a" strokeWidth="2.4" strokeLinecap="round" opacity=".6" />
          <path d="M40 110 C50 116 70 116 80 110" stroke="#8a4024" strokeWidth=".7" fill="none" opacity=".6" />
          <ellipse cx="60" cy="72" rx="26" ry="4.2" fill="#d98a5e" />
          {surface(60, 73, 23, 3.4)}
          <ellipse cx="60" cy="72" rx="26" ry="4.2" fill="none" stroke="#8a4024" strokeWidth="1" />
        </g>
      );
    default:
      return null;
  }
}

export function GarnishIcon({ kind, x, y }: { kind: string; x: number; y: number }) {
  const g = `translate(${x} ${y})`;
  if (kind === "olive" || kind === "evil-eye")
    return (
      <g transform={g}>
        <line x1="-14" y1="24" x2="14" y2="-22" stroke="#d9c7a0" strokeWidth="1.4" />
        <circle cx="14" cy="-22" r="1.8" fill="#c9a961" />
        {kind === "olive" ? (
          <>
            <ellipse rx="7.5" ry="5.8" fill="#7a8a32" transform="rotate(-50)" />
            <ellipse cx="-2" cy="-2" rx="3" ry="1.6" fill="#c8d27a" opacity=".6" transform="rotate(-50)" />
            <circle cx="3" cy="-3" r="2.2" fill="#c42a2a" />
          </>
        ) : (
          <>
            <circle r="7.2" fill="#1d4aa6" />
            <circle r="4.8" fill="#f7f7f2" />
            <circle r="3.2" fill="#58b4ea" />
            <circle r="1.6" fill="#0d0d12" />
            <ellipse cx="-2.6" cy="-3.4" rx="2" ry="1" fill="#fff" opacity=".6" transform="rotate(-35)" />
          </>
        )}
      </g>
    );
  if (kind === "cherry" || kind === "pomegranate")
    return (
      <g transform={g}>
        <path d="M0 -2 C2 -12 8 -17 15 -19" fill="none" stroke="#5b3a1a" strokeWidth="1.3" />
        <circle r="6.4" fill="#8e0f22" />
        <circle r="6.4" fill="url(#cherryShine)" />
        <ellipse cx="-2.2" cy="-2.4" rx="1.8" ry="1.2" fill="#fff" opacity=".7" />
      </g>
    );
  if (kind.includes("wheel") || kind === "orange-slice") {
    const c = kind.startsWith("lime") ? ["#7fae35", "#c9e27a"] : kind.startsWith("orange") ? ["#e8821c", "#f8c66a"] : ["#e8c62a", "#f8ec9a"];
    return (
      <g transform={g}>
        <circle r="10.5" fill={c[0]} />
        <circle r="9" fill="#fdf8e6" />
        <circle r="8.2" fill={c[1]} />
        {[0, 45, 90, 135].map((a) => (
          <line key={a} x1="-8" x2="8" transform={`rotate(${a})`} stroke="#fdf8e6" strokeWidth=".9" />
        ))}
        <circle r="1.4" fill="#fdf8e6" />
      </g>
    );
  }
  if (kind.includes("twist")) {
    const c = kind.startsWith("orange") ? "#e8821c" : kind.startsWith("grapefruit") ? "#f0705a" : "#e8c62a";
    return (
      <g transform={g} fill="none" strokeLinecap="round">
        <path d="M-4 8 C8 4 12 -8 2 -12 C-8 -16 -6 -2 4 -3 C14 -4 15 -16 8 -23" stroke={c} strokeWidth="3.6" />
        <path d="M-4 8 C8 4 12 -8 2 -12" stroke="#fff" strokeOpacity=".45" strokeWidth="1" />
      </g>
    );
  }
  if (kind === "mint" || kind === "shiso" || kind === "pineapple-leaf")
    return (
      <g transform={g}>
        {[
          [-30, "#3f7f2e"],
          [10, "#4d9a3a"],
          [40, "#3a7a2a"],
        ].map(([a, c], i) => (
          <g key={i} transform={`rotate(${a})`}>
            <path d="M0 0 C-6 -6 -6 -16 0 -22 C6 -16 6 -6 0 0Z" fill={kind === "shiso" ? "#7b2b5b" : (c as string)} />
            <path d="M0 -2 V-20" stroke="#fff" strokeOpacity=".35" strokeWidth=".6" />
          </g>
        ))}
      </g>
    );
  if (kind === "rose-petal" || kind === "cherry-blossom")
    return (
      <g transform={g} fill={kind === "rose-petal" ? "#d9506f" : "#f6b8c8"}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 0 C-4 -3 -5 -8 -2 -10 L0 -8.6 L2 -10 C5 -8 4 -3 0 0Z" />
        ))}
        <circle r="1.8" fill="#f3d36b" />
      </g>
    );
  if (kind === "coffee-beans")
    return (
      <g transform={g}>
        {[-7, 0, 7].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`}>
            <ellipse rx="3.2" ry="4.2" fill="#3a1f0e" />
            <path d="M0 -3.6 C-1 -1 1 1 0 3.6" stroke="#1a0c04" strokeWidth=".8" fill="none" />
          </g>
        ))}
      </g>
    );
  if (kind === "star-anise")
    return (
      <g transform={g} fill="#6b3a1a">
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="0" cy="-5" rx="2" ry="4.5" transform={`rotate(${i * 45})`} />
        ))}
      </g>
    );
  if (kind === "spruce" || kind === "rosemary")
    return (
      <g transform={g} strokeLinecap="round">
        <path d="M-4 10 C0 0 4 -10 6 -22" stroke="#5a3a1e" strokeWidth="1.4" fill="none" />
        {Array.from({ length: 9 }).map((_, i) => {
          const t = i / 8;
          const x = -4 + 10 * t;
          const y = 8 - 30 * t;
          const len = kind === "spruce" ? 6 - t * 2 : 7 - t * 3;
          return (
            <g key={i} stroke={kind === "spruce" ? (i % 2 ? "#2f6b45" : "#3f8a55") : "#7f9a7a"} strokeWidth={kind === "spruce" ? 1.3 : 1.8}>
              <path d={`M${x} ${y} l${-len} ${-len * 0.5}`} />
              <path d={`M${x} ${y} l${len} ${-len * 0.3}`} />
            </g>
          );
        })}
      </g>
    );
  if (kind === "lingonberry")
    return (
      <g transform={g}>
        <path d="M-2 -6 C-8 -12 -12 -10 -14 -6 C-10 -4 -6 -4 -2 -6Z" fill="#2f6b45" />
        <path d="M2 -6 C6 -13 11 -12 13 -8 C9 -5 6 -5 2 -6Z" fill="#3f8a55" />
        {[[-4, 0], [3, 1], [0, -5], [-1, 6]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="3.6" fill="#b3152c" />
            <circle cx={x - 1.1} cy={y - 1.2} r="1" fill="#fff" opacity=".6" />
          </g>
        ))}
      </g>
    );
  if (kind === "basil")
    return (
      <g transform={g}>
        {[[-25, "#3f8a3a"], [20, "#4f9a42"]].map(([a, c], i) => (
          <g key={i} transform={`rotate(${a})`}>
            <path d="M0 2 C-10 -4 -9 -18 0 -22 C9 -18 10 -4 0 2Z" fill={c as string} />
            <path d="M0 0 V-19 M0 -8 l-4 -3 M0 -8 l4 -3 M0 -14 l-3 -2 M0 -14 l3 -2" stroke="#fff" strokeOpacity=".3" strokeWidth=".6" fill="none" />
          </g>
        ))}
      </g>
    );
  if (kind === "grapes")
    return (
      <g transform={g}>
        <path d="M0 -10 C2 -16 6 -18 10 -18" stroke="#5a3a1e" strokeWidth="1.3" fill="none" />
        <path d="M4 -14 C8 -22 16 -20 16 -14 C12 -12 8 -12 4 -14Z" fill="#5e7a2e" />
        {[[0, -6], [-4, -6], [4, -6], [-2, -2], [2, -2], [0, 2], [-4, -10], [0, -10], [4, -10]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="2.6" fill="#5a2a5f" />
            <circle cx={x - 0.8} cy={y - 0.8} r=".7" fill="#fff" opacity=".45" />
          </g>
        ))}
      </g>
    );
  return null;
}

const RIM_GOLD: Partial<Record<WorldId, string>> = { maison: "#d9b25f", anatolia: "#d9a521", jazz: "#d9b25f", riviera: "#e3b341" };

export interface GlassProps {
  glass: Glass;
  color: string;
  opaque?: boolean;
  ice?: Ice;
  method?: Method;
  garnish?: string;
  size?: number;
  animate?: boolean;
}

/** The glass itself, with no hooks: drawn by GlassArt in the page and rendered to a string for share cards. */
export function GlassSvg({
  glass,
  color,
  opaque,
  ice = "none",
  method,
  garnish,
  size = 120,
  animate = true,
  world,
  uid,
}: GlassProps & { world: WorldId; uid: string }) {
  const s = SHAPES[glass];
  const foam = method === "dryshake";
  const fizz = glass === "highball" || glass === "flute" || glass === "wine";
  const empty = color === "transparent";
  const tikiMug = glass === "tiki";
  const copper = glass === "mug";
  const gx = s.rim[0] + s.rim[2] - 6;
  const gy = s.rim[1] - 2;
  const tumbler = glass === "rocks" || glass === "highball";
  const rimGold = RIM_GOLD[world];

  return (
    <svg width={size} height={(size * 160) / 120} viewBox="0 0 120 160" className={`glass-art gw-${world} ${animate ? "pour" : ""}`} aria-hidden>
      <defs>
        <clipPath id={`bowl${uid}`}>
          <path d={s.bowl} />
        </clipPath>
        <clipPath id={`liq${uid}`}>
          <path d={s.liquid} />
        </clipPath>
        <linearGradient id={`lq${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={opaque ? 0.92 : 0.62} />
          <stop offset="1" stopColor={color} stopOpacity={opaque ? 1 : 0.92} />
        </linearGradient>
        <linearGradient id={`gl${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".12" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".02" />
          <stop offset=".85" stopColor="#fff" stopOpacity=".08" />
          <stop offset="1" stopColor="#fff" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={`iri${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7fe6ff" />
          <stop offset=".5" stopColor="#9b7bff" />
          <stop offset="1" stopColor="#ff7ac8" />
        </linearGradient>
        <radialGradient id={`ice${uid}`} cx=".3" cy=".25" r=".9">
          <stop offset="0" stopColor="#fff" stopOpacity=".85" />
          <stop offset=".5" stopColor="#e8f4ff" stopOpacity=".35" />
          <stop offset="1" stopColor="#bcd8ee" stopOpacity=".18" />
        </radialGradient>
        <radialGradient id="cherryShine" cx=".3" cy=".3" r=".8">
          <stop offset="0" stopColor="#ff6b7a" stopOpacity=".7" />
          <stop offset="1" stopColor="#5a0010" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`cu${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#7a3a1a" />
          <stop offset=".25" stopColor="#e8a06a" />
          <stop offset=".5" stopColor="#b8693a" />
          <stop offset="1" stopColor="#5a2a12" />
        </linearGradient>
        <linearGradient id={`brass${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#7a5a22" />
          <stop offset=".3" stopColor="#f3d98a" />
          <stop offset=".6" stopColor="#c79a2a" />
          <stop offset="1" stopColor="#5a3a12" />
        </linearGradient>
        <pattern id={`kiriko${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 5 L5 0 L10 5 L5 10 Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".7" />
          <path d="M5 0 V10 M0 5 H10" stroke="#fff" strokeOpacity=".25" strokeWidth=".4" />
        </pattern>
        <filter id={`glow${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      {glass === "istikan" && (
        <g>
          <ellipse cx="60" cy="143" rx="30" ry="6" fill="#fbf9f4" />
          <ellipse cx="60" cy="143" rx="30" ry="6" fill="none" stroke="#c8323c" strokeWidth="1.4" />
          <ellipse cx="60" cy="142" rx="18" ry="3" fill="none" stroke="#d9a521" />
        </g>
      )}
      {glass === "flask" && <ellipse cx="60" cy="144" rx="26" ry="5" fill="none" stroke="#a8814f" strokeWidth="4" />}
      {/* cast shadow on the counter */}
      <ellipse cx="60" cy="152" rx={glass === "highball" || glass === "tiki" ? 34 : 30} ry="4" fill="#000" opacity=".35" />
      {!empty && !opaque && <ellipse cx="60" cy="152" rx="20" ry="2.6" fill={color} opacity=".25" />}

      {/* cosmos glow */}
      {world === "cosmos" && !empty && <path d={s.liquid} fill={color} opacity=".55" filter={`url(#glow${uid})`} />}

      {/* stem and foot */}
      {s.stem && (
        <g>
          <path d={s.stem} fill="#fff" fillOpacity=".18" stroke="#fff" strokeOpacity=".55" strokeWidth=".7" />
          <path d={s.stem} fill={`url(#gl${uid})`} />
        </g>
      )}
      {s.foot && (
        <g>
          <ellipse cx={s.foot[0]} cy={s.foot[1]} rx={s.foot[2]} ry="4.2" fill="#fff" fillOpacity=".16" stroke="#fff" strokeOpacity=".55" strokeWidth=".7" />
          <ellipse cx={s.foot[0] - 6} cy={s.foot[1] - 1} rx={s.foot[2] * 0.5} ry="1.2" fill="#fff" opacity=".35" />
        </g>
      )}

      {/* the toddy glass's handle, glass like the body, and the steam of a hot drink */}
      {glass === "toddy" && (
        <g>
          <path d="M84.5 46 C103 45 106 86 83 92" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="6" strokeLinecap="round" />
          <path d="M84.5 46 C103 45 106 86 83 92" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".8" />
          <path d="M86 50.5 C98 51 100 82 84 87" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".7" />
          {!empty && (
            <g className="steam" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round">
              <path d="M50 26 C46 20 54 16 50 9" strokeOpacity=".22" />
              <path d="M62 24 C58 17 67 13 62 5" strokeOpacity=".18" />
              <path d="M72 27 C69 22 75 18 72 12" strokeOpacity=".14" />
            </g>
          )}
        </g>
      )}
      {/* vessel */}
      {OPAQUE_VESSELS.has(glass) ? (
        <SolidVessel glass={glass} color={color} empty={empty} uid={uid} />
      ) : copper ? (
        <g>
          <path d={s.bowl} fill={`url(#cu${uid})`} />
          <path d="M94 66 C114 66 114 118 92 118" stroke={`url(#cu${uid})`} strokeWidth="6" fill="none" />
          <path d="M34 54 V140" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
          {!empty && <ellipse cx="60" cy="48" rx="32" ry="4" fill={color} />}
          <ellipse cx="60" cy="46" rx="34" ry="4.4" fill="none" stroke="#f3c79a" strokeWidth="1.4" />
        </g>
      ) : tikiMug ? (
        <g>
          <path d={s.bowl} fill="#8a5a2b" />
          <path d={s.bowl} fill={`url(#gl${uid})`} opacity=".7" />
          <g stroke="#3a2210" strokeWidth="2.6" fill="none" strokeLinecap="round">
            <path d="M40 62 L54 58 M66 58 L80 62" />
            <path d="M44 72 q4 -6 8 0 M68 72 q4 -6 8 0" />
            <path d="M60 76 L55 98 L65 98" />
            <path d="M42 112 Q60 128 78 112 Z" fill="#3a2210" />
            <path d="M48 112 v5 M54 113 v6 M60 113 v6 M66 113 v6 M72 112 v5" stroke="#f4ead2" strokeWidth="1.4" />
            <path d="M33 40 H87 M35 136 H85" strokeWidth="1.6" />
          </g>
          {!empty && <ellipse cx="60" cy="26" rx="30" ry="4" fill={color} />}
          <ellipse cx="60" cy="24" rx="32" ry="4.4" fill="none" stroke="#c9a25a" strokeWidth="1.2" />
        </g>
      ) : (
        <g>
          {/* glass body */}
          <path d={s.bowl} fill="#fff" fillOpacity={glass === "iceglass" ? 0.3 : world === "alchemist" ? 0.1 : 0.07} />
          {/* liquid */}
          {!empty && (
            <g clipPath={`url(#liq${uid})`}>
              <rect className="liquid" x="0" y="0" width="120" height="160" fill={`url(#lq${uid})`} />
              {foam && <rect x="0" y={s.top - 1} width="120" height="8" fill="#fbf7ec" />}
              {foam && <rect x="0" y={s.top + 6} width="120" height="2" fill="#fff" opacity=".5" />}
              {fizz &&
                Array.from({ length: 12 }).map((_, i) => (
                  <circle key={i} className="bubble" style={{ animationDelay: `${i * 0.31}s` }} cx={s.rim[0] - 16 + ((i * 13) % 32)} cy={s.bottom - 4} r={0.8 + (i % 3) * 0.4} fill="#fff" opacity=".75" />
                ))}
            </g>
          )}
          {/* ice */}
          <g clipPath={`url(#bowl${uid})`}>
            {ice === "sphere" && (
              <g>
                <circle cx="60" cy={s.bottom - 24} r="23" fill={`url(#ice${uid})`} stroke="#fff" strokeOpacity=".6" strokeWidth=".8" />
                <ellipse cx="52" cy={s.bottom - 34} rx="7" ry="4" fill="#fff" opacity=".6" />
              </g>
            )}
            {ice === "cube" &&
              [
                [38, s.top + 2, -12],
                [58, s.top + 14, 8],
                [44, s.top + 26, 20],
              ].map(([x, y, r], i) => (
                <g key={i} transform={`rotate(${r} ${x + 10} ${y + 10})`}>
                  <rect x={x} y={y} width="21" height="21" rx="4" fill={`url(#ice${uid})`} stroke="#fff" strokeOpacity=".7" strokeWidth=".7" />
                  <path d={`M${x + 3} ${y + 4} h10`} stroke="#fff" strokeOpacity=".9" strokeWidth="1.2" strokeLinecap="round" />
                </g>
              ))}
            {ice === "collins" && (
              <g>
                <rect x="48" y={s.top - 4} width="24" height={s.bottom - s.top - 2} rx="4" fill={`url(#ice${uid})`} stroke="#fff" strokeOpacity=".6" strokeWidth=".7" />
                <path d={`M52 ${s.top + 2} V${s.bottom - 10}`} stroke="#fff" strokeOpacity=".8" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            )}
            {ice === "crushed" &&
              Array.from({ length: 30 }).map((_, i) => (
                <path key={i} d={`M${28 + ((i * 37) % 64)} ${s.top - 2 + ((i * 53) % Math.max(10, s.bottom - s.top - 6))} l${3 + (i % 3)} -2 l2 ${3 + (i % 2)} l-${4 + (i % 2)} 2 Z`} fill="#fff" opacity=".55" />
              ))}
          </g>
          {/* meniscus */}
          {!empty && <ellipse cx={s.rim[0]} cy={s.top} rx={(s.rim[2] * (s.top - s.rim[1] > 20 ? 0.86 : 0.96))} ry="2.2" fill={opaque ? "#fff" : color} opacity={opaque ? 0.25 : 0.55} />}

          {/* world craft */}
          {world === "sakura" && (
            <g clipPath={`url(#bowl${uid})`}>
              <rect x="0" y={tumbler ? s.top + (s.bottom - s.top) * 0.35 : s.band[0]} width="120" height="160" fill={glass === "highball" || glass === "flute" ? "#c8102e" : "#1f4fa8"} opacity=".55" />
              <rect x="0" y={tumbler ? s.top + (s.bottom - s.top) * 0.35 : s.band[0]} width="120" height="160" fill={`url(#kiriko${uid})`} />
            </g>
          )}
          {world === "anatolia" && (
            <g clipPath={`url(#bowl${uid})`} fill="none" stroke="#d9a521" strokeWidth=".8" opacity=".9">
              {[-1, 0, 1].map((k) => (
                <path key={k} transform={`translate(${s.rim[0] + k * 14} ${s.band[1] + 2}) scale(.32)`} d="M0 -26 C6 -16 14 -14 14 -2 C14 8 6 12 0 12 C-6 12 -14 8 -14 -2 C-14 -14 -6 -16 0 -26Z M0 12 V26" />
              ))}
            </g>
          )}
          {world === "jazz" && (
            <g clipPath={`url(#bowl${uid})`} stroke="#fff" strokeOpacity=".45" fill="none" strokeWidth=".6">
              {Array.from({ length: 6 }).map((_, i) => (
                <path key={i} d={`M${s.rim[0] - 40 + i * 16} ${s.band[1] + 2} a8 8 0 0 1 16 0`} />
              ))}
              {Array.from({ length: 6 }).map((_, i) => (
                <path key={`r${i}`} d={`M${s.rim[0] - 32 + i * 16} ${s.band[1] + 2} v-8`} />
              ))}
            </g>
          )}
          {world === "maison" && tumbler && (
            <g clipPath={`url(#bowl${uid})`} stroke="#fff" strokeOpacity=".35" strokeWidth=".7">
              {Array.from({ length: 12 }).map((_, i) => (
                <path key={i} d={`M${18 + i * 8} ${s.rim[1] + 8} L${14 + i * 8} ${s.bottom}`} />
              ))}
            </g>
          )}
          {world === "maison" && !tumbler && (
            <g clipPath={`url(#bowl${uid})`} stroke="#fff" strokeOpacity=".3" strokeWidth=".6" fill="none">
              {Array.from({ length: 9 }).map((_, i) => (
                <path key={i} d={`M${s.rim[0] - 32 + i * 8} ${s.bottom + 4} L${s.rim[0]} ${s.band[0]}`} />
              ))}
            </g>
          )}
          {(world === "alchemist" || glass === "beaker" || glass === "flask") && (
            <g stroke="#fff" strokeOpacity=".7" strokeWidth=".7" fontSize="4" fill="#fff" fillOpacity=".7">
              {Array.from({ length: 5 }).map((_, i) => {
                const y = s.bottom - 6 - i * ((s.bottom - s.top) / 5);
                const x = s.rim[0] + s.rim[2] * 0.42;
                return (
                  <g key={i}>
                    <line x1={x} y1={y} x2={x + (i % 2 ? 4 : 7)} y2={y} />
                    {i % 2 === 0 && <text x={x + 8.5} y={y + 1.4} stroke="none">{(i + 1) * 25}</text>}
                  </g>
                );
              })}
            </g>
          )}
          {world === "tiki" && (
            <g clipPath={`url(#bowl${uid})`}>
              <rect x="0" y={s.bottom - (s.bottom - s.top) * 0.42} width="120" height="160" fill="#c9a25a" />
              {Array.from({ length: 10 }).map((_, i) => (
                <rect key={i} x={i * 12} y={s.bottom - (s.bottom - s.top) * 0.42} width="10" height="160" rx="4" fill={i % 2 ? "#b8914c" : "#d9b56a"} />
              ))}
              <rect x="0" y={s.bottom - (s.bottom - s.top) * 0.42} width="120" height="2.4" fill="#6b4a1f" />
              <rect x="0" y={s.bottom - (s.bottom - s.top) * 0.22} width="120" height="2" fill="#6b4a1f" />
            </g>
          )}

          {world === "boreal" && (
            <g clipPath={`url(#bowl${uid})`}>
              <rect x="0" y={s.bottom - (s.bottom - s.top) * 0.38} width="120" height="160" fill="#fff" opacity=".18" />
              <g stroke="#fff" strokeOpacity=".55" strokeWidth=".6" fill="none">
                {Array.from({ length: 7 }).map((_, i) => {
                  const x = s.rim[0] - s.rim[2] + 6 + i * ((s.rim[2] * 2 - 12) / 6);
                  const y = s.bottom - (s.bottom - s.top) * 0.38;
                  return <path key={i} d={`M${x} ${y + 4} v-6 m-2.4 1.4 l4.8 2.8 m0 -2.8 l-4.8 2.8`} />;
                })}
              </g>
            </g>
          )}
          {world === "riviera" && s.stem && (
            <g clipPath={`url(#bowl${uid})`} fill="none" stroke="#e3b341" strokeOpacity=".75" strokeWidth=".7">
              <path d={`M${s.rim[0] - s.rim[2]} ${s.band[0] + 4} C${s.rim[0] - s.rim[2] / 2} ${s.band[0] - 2} ${s.rim[0] - 6} ${s.band[0] + 8} ${s.rim[0] + 2} ${s.band[0] + 2} S${s.rim[0] + s.rim[2] / 2} ${s.band[0] - 2} ${s.rim[0] + s.rim[2]} ${s.band[0] + 4}`} />
              {[-0.6, 0, 0.6].map((k) => (
                <g key={k} transform={`translate(${s.rim[0] + k * s.rim[2]} ${s.band[0] + 6})`} fill="#e3b341" fillOpacity=".55" stroke="none">
                  <circle r="1.2" cx="-1.2" /><circle r="1.2" cx="1.2" /><circle r="1.2" cy="2" />
                </g>
              ))}
            </g>
          )}
          {glass === "iceglass" && (
            <g clipPath={`url(#bowl${uid})`}>
              <path d={s.bowl} fill={`url(#ice${uid})`} opacity=".9" />
              <path d={s.liquid} fill={empty ? "transparent" : color} opacity=".55" />
              <g stroke="#fff" strokeOpacity=".75" strokeWidth=".7" fill="none">
                <path d="M34 90 L42 98 L40 110 M84 76 L78 92 L86 104 M52 140 L58 132 L66 140" />
              </g>
            </g>
          )}

          {/* glass shading, highlights and edges */}
          <path d={s.bowl} fill={`url(#gl${uid})`} />
          <path d={`M${s.rim[0] - s.rim[2] + 7} ${s.rim[1] + 8} Q${s.rim[0] - s.rim[2] + 9} ${(s.rim[1] + s.bottom) / 2} ${s.rim[0] - s.rim[2] + 14} ${s.bottom - 8}`} stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d={`M${s.rim[0] + s.rim[2] - 9} ${s.rim[1] + 12} V${s.rim[1] + 24}`} stroke="#fff" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round" />
          <path d={s.bowl} fill="none" stroke={world === "cosmos" ? `url(#iri${uid})` : "#fff"} strokeOpacity={world === "cosmos" ? 0.95 : 0.6} strokeWidth={world === "cosmos" ? 1.4 : 1} />
          {s.base && (
            <g>
              <rect x={s.base[0]} y={s.base[1]} width={s.base[2]} height={s.base[3]} fill="#fff" fillOpacity=".22" />
              <path d={`M${s.base[0] + 4} ${s.base[1] + 3} H${s.base[0] + s.base[2] - 4}`} stroke="#fff" strokeOpacity=".7" strokeWidth="1" />
            </g>
          )}
          {/* condensation */}
          {ice !== "none" &&
            Array.from({ length: 16 }).map((_, i) => (
              <circle key={i} cx={s.rim[0] - s.rim[2] * 0.7 + ((i * 29) % (s.rim[2] * 1.4))} cy={s.top + 6 + ((i * 41) % Math.max(8, s.bottom - s.top - 8))} r={0.6 + (i % 3) * 0.35} fill="#fff" opacity=".55" />
            ))}
        </g>
      )}

      {/* rim */}
      {!copper && !tikiMug && !OPAQUE_VESSELS.has(glass) && (
        <g>
          <ellipse cx={s.rim[0]} cy={s.rim[1]} rx={s.rim[2]} ry="3" fill="none" stroke={rimGold ?? (world === "cosmos" ? `url(#iri${uid})` : "#fff")} strokeOpacity={rimGold ? 1 : 0.75} strokeWidth={rimGold ? 1.6 : 1} />
          <path d={`M${s.rim[0] - s.rim[2] * 0.7} ${s.rim[1] - 1.6} Q${s.rim[0] - s.rim[2] * 0.3} ${s.rim[1] - 3} ${s.rim[0]} ${s.rim[1] - 3}`} stroke="#fff" strokeOpacity=".9" strokeWidth="1" fill="none" />
        </g>
      )}
      {garnish && garnish !== "none" && <GarnishIcon kind={garnish} x={gx} y={gy} />}
    </svg>
  );
}
