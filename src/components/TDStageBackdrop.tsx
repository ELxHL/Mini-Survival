import { memo } from 'react';

/**
 * Hand-painted style procedural Tower Defense meadow & dirt-path battlefield backdrop.
 * Zero external raster images — crafted purely with layered SVG geometry, grass tufts,
 * split-rail wooden fences, cobblestone tower pads with arrow signs, and subtle shading.
 */
export const TDStageBackdrop = memo(function TDStageBackdrop() {
  return (
    <g id="td-stage-backdrop">
      <defs>
        <linearGradient id="td-grass-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9db343" />
          <stop offset="55%" stopColor="#8ca236" />
          <stop offset="100%" stopColor="#7d942f" />
        </linearGradient>
        <linearGradient id="td-dirt-road" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8dac0" />
          <stop offset="50%" stopColor="#e3d2b3" />
          <stop offset="100%" stopColor="#d7c29f" />
        </linearGradient>
        <radialGradient id="td-sun-wash" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#f6f1b8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#354612" stopOpacity="0.16" />
        </radialGradient>
        <radialGradient id="td-stone-pad" cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#d8d6cf" />
          <stop offset="72%" stopColor="#b8b5aa" />
          <stop offset="100%" stopColor="#949084" />
        </radialGradient>
      </defs>

      {/* Lush warm meadow grass base */}
      <rect x="-460" y="-300" width="920" height="600" fill="url(#td-grass-base)" />

      {/* Organic sunlit meadow patches */}
      <ellipse cx="-240" cy="-140" rx="190" ry="95" fill="#aac04c" opacity="0.55" />
      <ellipse cx="260" cy="140" rx="220" ry="110" fill="#a2b846" opacity="0.45" />
      <ellipse cx="140" cy="-175" rx="210" ry="85" fill="#b4c652" opacity="0.42" />
      <ellipse cx="-290" cy="160" rx="170" ry="95" fill="#778e2c" opacity="0.4" />

      {/* Upper-edge camp silhouette (watchtower banner & canvas tent framing the scene) */}
      <g opacity="0.96">
        {/* Soft earthen clearing behind top camp */}
        <path
          d="M -460 -300 L 460 -300 L 460 -150 C 310 -158, 120 -170, -40 -160 C -200 -152, -330 -165, -460 -154 Z"
          fill="#6f8034"
          opacity="0.38"
        />
        {/* Wooden watchtower base (top left) */}
        <g transform="translate(-265 -212)">
          <rect x="-34" y="-6" width="14" height="58" fill="#8b5a2b" stroke="#2d1c0d" strokeWidth="2.8" />
          <rect x="20" y="-6" width="14" height="58" fill="#7c4e24" stroke="#2d1c0d" strokeWidth="2.8" />
          <line x1="-26" y1="14" x2="26" y2="38" stroke="#6f431e" strokeWidth="8" />
          <line x1="26" y1="14" x2="-26" y2="38" stroke="#6f431e" strokeWidth="8" />
          <path
            d="M -20 -16 L 20 -16 L 20 12 L 0 28 L -20 12 Z"
            fill="#b82c24"
            stroke="#2d1c0d"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M -8 -2 L 8 10 M 8 -2 L -8 10"
            stroke="#f4c74e"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>

        {/* Cream military camp tent (top center-right) */}
        <g transform="translate(82 -218)">
          <path
            d="M -52 38 L -34 -34 L 34 -38 L 62 32 Z"
            fill="#cbb78f"
            stroke="#2f2418"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M -34 -34 L 0 38 L 36 36 L 34 -38 Z"
            fill="#b9a37a"
            stroke="#2f2418"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M -18 36 L -4 -6 L 14 36 Z"
            fill="#5d462e"
            stroke="#2f2418"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>

        {/* Weapon rack & wooden barrel (top far right) */}
        <g transform="translate(238 -204)">
          <rect x="-32" y="-22" width="64" height="44" rx="4" fill="#7c522c" stroke="#2d1c0d" strokeWidth="2.5" />
          <line x1="-18" y1="-34" x2="-12" y2="18" stroke="#c7ccd1" strokeWidth="4" />
          <line x1="0" y1="-38" x2="2" y2="18" stroke="#c7ccd1" strokeWidth="4" />
          <line x1="16" y1="-32" x2="12" y2="18" stroke="#c7ccd1" strokeWidth="4" />
          <ellipse cx="62" cy="14" rx="18" ry="22" fill="#8b5d33" stroke="#2d1c0d" strokeWidth="2.5" />
          <path d="M 46 6 Q 62 12 78 6 M 46 22 Q 62 28 78 22" fill="none" stroke="#3c342e" strokeWidth="3" />
        </g>
      </g>

      {/* Stylized leafy bushes bordering the upper bank */}
      {[
        { x: -165, y: -195, r: 28, c: '#5c8a2a' },
        { x: -135, y: -188, r: 22, c: '#74a135' },
        { x: -348, y: -178, r: 26, c: '#547f25' },
        { x: -45, y: -206, r: 24, c: '#65912c' },
        { x: 182, y: -178, r: 20, c: '#5e882b' },
      ].map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y})`}>
          <circle cx="0" cy="4" r={b.r} fill="#3d5c1a" />
          <circle cx="0" cy="0" r={b.r * 0.92} fill={b.c} stroke="#2a3d12" strokeWidth="2.4" />
          <circle cx={-b.r * 0.28} cy={-b.r * 0.22} r={b.r * 0.35} fill="#8fbb3f" opacity="0.7" />
        </g>
      ))}

      {/* Winding dirt road — dark ink outer edge + warm bank bevel + bright dirt path */}
      <g>
        {/* Outer dirt border (hand-painted edge) */}
        <path
          d="M -465 92 L 152 92 C 192 92, 206 78, 206 40 L 206 -82 C 206 -112, 224 -128, 260 -128 L 465 -128 L 465 -36 L 318 -36 C 296 -36, 286 -24, 286 0 L 286 305 L 154 305 L 154 188 C 154 166, 138 158, 114 158 L -465 158 Z"
          fill="#6e7030"
          stroke="#4b4724"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Main cream dirt road */}
        <path
          d="M -465 97 L 152 97 C 192 97, 211 82, 211 40 L 211 -82 C 211 -108, 226 -123, 260 -123 L 465 -123 L 465 -42 L 318 -42 C 292 -42, 280 -26, 280 0 L 280 305 L 160 305 L 160 186 C 160 162, 142 152, 116 152 L -465 152 Z"
          fill="url(#td-dirt-road)"
          stroke="#b89f78"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Subtle inner wheel-rut / worn path highlight */}
        <path
          d="M -465 124 L 156 124 C 218 124, 246 98, 246 38 L 246 -56 C 246 -78, 262 -82, 286 -82 L 465 -82"
          fill="none"
          stroke="#f2e7d2"
          strokeWidth="22"
          opacity="0.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Small painted pebbles along the dirt road */}
        {[
          [-215, 112, 4],
          [-130, 140, 3],
          [-32, 108, 3.5],
          [112, 138, 4],
          [238, 46, 3.5],
          [264, -22, 4],
          [224, -76, 3],
          [340, -96, 4],
          [198, 228, 3.8],
        ].map(([px, py, pr], i) => (
          <ellipse key={i} cx={px} cy={py} rx={pr} ry={pr * 0.62} fill="#baa482" opacity="0.7" />
        ))}
      </g>

      {/* Split-rail wooden fences hugging the upper & lower edges of the road */}
      {[
        { x1: -440, x2: -135, y: 66 },
        { x1: -440, x2: -155, y: -62 },
        { x1: -440, x2: -175, y: 186 },
      ].map((fence, fi) => {
        const posts: number[] = [];
        for (let px = fence.x1; px <= fence.x2; px += 72) {
          posts.push(px);
        }
        return (
          <g key={fi}>
            <rect
              x={fence.x1}
              y={fence.y - 18}
              width={fence.x2 - fence.x1}
              height="7"
              rx="2"
              fill="#a67238"
              stroke="#33200f"
              strokeWidth="2.2"
            />
            <rect
              x={fence.x1}
              y={fence.y - 6}
              width={fence.x2 - fence.x1}
              height="7"
              rx="2"
              fill="#92602c"
              stroke="#33200f"
              strokeWidth="2.2"
            />
            {posts.map((px) => (
              <g key={px} transform={`translate(${px} ${fence.y})`}>
                <ellipse cx="0" cy="14" rx="10" ry="3.5" fill="#4f5f1d" opacity="0.55" />
                <rect
                  x="-7"
                  y="-24"
                  width="14"
                  height="38"
                  rx="2.5"
                  fill="#8c5b2b"
                  stroke="#33200f"
                  strokeWidth="2.4"
                />
                <ellipse cx="0" cy="-24" rx="7" ry="3.2" fill="#ba894f" stroke="#33200f" strokeWidth="1.8" />
              </g>
            ))}
          </g>
        );
      })}

      {/* Sandbags & spear barricade on left edge */}
      <g transform="translate(-338 -6)">
        <ellipse cx="0" cy="24" rx="44" ry="12" fill="#51621d" opacity="0.5" />
        <rect x="-24" y="-8" width="46" height="16" rx="7" fill="#d9be83" stroke="#3e2f19" strokeWidth="2.2" />
        <rect x="-12" y="6" width="48" height="16" rx="7" fill="#c9ab6f" stroke="#3e2f19" strokeWidth="2.2" />
        <rect x="-30" y="10" width="44" height="15" rx="7" fill="#e1c78e" stroke="#3e2f19" strokeWidth="2.2" />
      </g>

      {/* Cobblestone Tower Placement Pads with wooden down-arrow signs */}
      {[
        { x: 0, y: 214, scale: 0.96 },
        { x: 356, y: 58, scale: 0.92 },
        { x: 356, y: 214, scale: 0.96 },
      ].map((pad, idx) => (
        <g key={idx} transform={`translate(${pad.x} ${pad.y}) scale(${pad.scale})`}>
          <ellipse cx="0" cy="6" rx="68" ry="38" fill="#586a21" opacity="0.45" />
          <ellipse
            cx="0"
            cy="0"
            rx="66"
            ry="35"
            fill="url(#td-stone-pad)"
            stroke="#3d3a34"
            strokeWidth="2.6"
            strokeDasharray="10 4"
          />
          <ellipse cx="0" cy="-1" rx="56" ry="27" fill="none" stroke="#e8e6df" strokeWidth="1.5" opacity="0.55" />
          {/* Wooden sign post with white arrow box */}
          <rect x="-5" y="-22" width="10" height="34" rx="2" fill="#1e1b18" />
          <rect
            x="-22"
            y="-44"
            width="44"
            height="30"
            rx="4"
            fill="#d8dac8"
            stroke="#2a2722"
            strokeWidth="2.6"
          />
          <path d="M 0 -37 L 0 -22 M -9 -29 L 0 -20 L 9 -29" fill="none" stroke="#1e1b18" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}

      {/* Subtle hand-drawn grass blade tufts & tiny meadow wildflowers */}
      {[
        [-210, -108],
        [-72, -138],
        [40, -142],
        [152, -124],
        [-295, 224],
        [330, 146],
        [110, 238],
        [-115, 240],
      ].map(([gx, gy], i) => (
        <path
          key={i}
          d={`M ${gx} ${gy} L ${gx - 5} ${gy - 12} M ${gx} ${gy} L ${gx + 1} ${gy - 16} M ${gx} ${gy} L ${gx + 8} ${gy - 11}`}
          fill="none"
          stroke="#4c6419"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ))}

      {[
        [-188, -126, '#f6f2c8'],
        [-248, -94, '#ffffff'],
        [168, -102, '#fae27b'],
        [312, 168, '#f6f2c8'],
        [-144, 218, '#fae27b'],
        [86, 222, '#ffffff'],
      ].map(([fx, fy, color], i) => (
        <g key={`f${i}`} transform={`translate(${fx} ${fy})`}>
          <circle cx="-3" cy="0" r="2.6" fill={color as string} />
          <circle cx="3" cy="0" r="2.6" fill={color as string} />
          <circle cx="0" cy="-3" r="2.6" fill={color as string} />
          <circle cx="0" cy="3" r="2.6" fill={color as string} />
          <circle cx="0" cy="0" r="1.8" fill="#d99418" />
        </g>
      ))}

      {/* Warm painted sunlight vignette wash */}
      <rect x="-460" y="-300" width="920" height="600" fill="url(#td-sun-wash)" pointerEvents="none" />
    </g>
  );
});
