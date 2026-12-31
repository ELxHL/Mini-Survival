import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ENEMY_ARCHETYPES,
  getStageWavePlan,
  loadStageStars,
} from '../game/campaignWaves';
import { getEnemyThumb64 } from '../game/canvasSpriteCache';
import {
  CHAPTER_1_STAGES,
  CHAPTER_ZONES,
  TOTAL_STAGES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildSmoothSvgPath,
  getStageByNumber,
  getZoneForScrollX,
  type ChapterZoneId,
  type StageNode,
} from '../game/chapterMapData';
import { prebakeModularStage } from '../game/modularMapBaker';
import type { PixelEnemyKey } from '../game/pixelSprites';
import { getResolvedMapLayout } from '../game/realCampaignData';
import { playHudClickSound } from '../hud/soundFx';

interface ChapterMapScreenProps {
  selectedStage: number;
  highestUnlocked?: number;
  onSelectStage: (stage: number) => void;
  onOpenStagePreview: (stage: number) => void;
  onBackToLobby: () => void;
}

const INK = '#1d151b';

/* ── Pure-code Smooth Cel-Shaded SVG Icons ── */
function MapStar({ filled, className = 'h-3 w-3' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.4l2.86 5.8 6.4.93-4.63 4.51 1.09 6.38L12 17.01l-5.72 3.01 1.09-6.38L2.74 9.13l6.4-.93L12 2.4z"
        fill={filled ? '#F7C948' : '#3a2d25'}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {filled ? (
        <path d="M12 5.2l1.6 3.3 3.6.5-2.6 2.5-.6-3.7-2-2.6z" fill="#FFF7C4" opacity="0.78" />
      ) : null}
    </svg>
  );
}

function MapLock({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M7 11V8a5 5 0 0 1 10 0v3"
        fill="none"
        stroke="#DDD3C2"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <rect x="5" y="10.5" width="14" height="10.5" rx="2.5" fill="#7D756D" stroke={INK} strokeWidth="2" />
      <circle cx="12" cy="15.5" r="1.7" fill="#231915" />
    </svg>
  );
}

function MapBossCrest({ isFinal }: { isFinal: boolean }) {
  return (
    <svg
      viewBox="0 0 40 28"
      className={`pointer-events-none -mb-1 drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] ${
        isFinal ? 'h-6 w-9 sm:h-7 sm:w-10' : 'h-5 w-7 sm:h-6 sm:w-8'
      }`}
      aria-hidden="true"
    >
      <path
        d="M3 22L6 7l7 6L20 3l7 10 7-6 3 15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        fill={isFinal ? '#F7C948' : '#E8AE30'}
        stroke={INK}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="15.5" r="3.4" fill="#D13038" stroke={INK} strokeWidth="1.5" />
      <circle cx="11.5" cy="17.5" r="1.8" fill="#68B8E8" stroke={INK} strokeWidth="1.1" />
      <circle cx="28.5" cy="17.5" r="1.8" fill="#68B8E8" stroke={INK} strokeWidth="1.1" />
    </svg>
  );
}

function MapSkullMini({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5C7 2.5 3.5 6.1 3.5 10.6c0 2.8 1.3 5 3.2 6.3V20a1.5 1.5 0 0 0 1.5 1.5h7.6a1.5 1.5 0 0 0 1.5-1.5v-3.1c1.9-1.3 3.2-3.5 3.2-6.3 0-4.5-3.5-8.1-8.5-8.1z"
        fill="#FFF3DE"
        stroke={INK}
        strokeWidth="2"
      />
      <circle cx="8.8" cy="11.2" r="2.1" fill="#320E12" />
      <circle cx="15.2" cy="11.2" r="2.1" fill="#320E12" />
      <path d="M11 14.5h2l-1 1.8z" fill="#320E12" />
    </svg>
  );
}

function CompassRose() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="pointer-events-none absolute top-14 left-3 z-20 hidden h-16 w-16 opacity-80 drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)] sm:block md:h-20 md:w-20"
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="46" fill="#2A1C15" fillOpacity="0.58" stroke="#E5C170" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="39" fill="none" stroke="#F7E3A8" strokeWidth="1.2" strokeDasharray="3 4" opacity="0.7" />
      {/* Main 4 points */}
      <polygon points="60,12 69,60 60,54 51,60" fill="#F2C85B" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="60,108 69,60 60,66 51,60" fill="#9E8254" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="108,60 60,69 66,60 60,51" fill="#E6BC5A" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="12,60 60,69 54,60 60,51" fill="#9E8254" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      {/* Diagonal minor points */}
      <polygon points="28,28 56,56 49,56 56,49" fill="#FFF3C8" opacity="0.85" />
      <polygon points="92,28 64,56 71,56 64,49" fill="#FFF3C8" opacity="0.85" />
      <polygon points="92,92 64,64 71,64 64,71" fill="#A68C60" opacity="0.85" />
      <polygon points="28,92 56,64 49,64 56,71" fill="#A68C60" opacity="0.85" />
      <circle cx="60" cy="60" r="7" fill="#D9453A" stroke={INK} strokeWidth="2" />
      <circle cx="58.5" cy="58.5" r="2.2" fill="#FFD3C4" />
      <text x="60" y="9" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFF2B8" stroke={INK} strokeWidth="2.5" paintOrder="stroke">
        B
      </text>
    </svg>
  );
}

function TreeCluster({
  variant = 'oak',
}: {
  variant?: 'oak' | 'pine' | 'autumn' | 'blossom' | 'dark';
}) {
  const palette =
    variant === 'pine'
      ? { trunk: '#593A22', shade: '#1D422B', mid: '#2E653D', hi: '#5A964D' }
      : variant === 'autumn'
        ? { trunk: '#5C371E', shade: '#8A3A1E', mid: '#C46D28', hi: '#E8A845' }
        : variant === 'blossom'
          ? { trunk: '#5E3D29', shade: '#B55B78', mid: '#E38BA6', hi: '#FAD0DE' }
          : variant === 'dark'
            ? { trunk: '#33201E', shade: '#241F30', mid: '#3B304A', hi: '#5E4D6E' }
            : { trunk: '#613E21', shade: '#274F2B', mid: '#447A38', hi: '#7AB052' };

  return (
    <g>
      <ellipse cx="0" cy="5" rx="23" ry="6.5" fill="rgba(16,18,14,0.3)" />
      {variant === 'pine' || variant === 'dark' ? (
        <>
          <rect x="-4" y="-12" width="8" height="17" rx="2" fill={palette.trunk} stroke={INK} strokeWidth="2.2" />
          <path d="M-24 -5 L0 -42 L24 -5 Z" fill={palette.shade} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M-20 -22 L0 -58 L20 -22 Z" fill={palette.mid} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M-15 -38 L0 -70 L15 -38 Z" fill={palette.hi} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <rect x="-5" y="-18" width="10" height="23" rx="2.5" fill={palette.trunk} stroke={INK} strokeWidth="2.4" />
          <circle cx="-12" cy="-26" r="18" fill={palette.shade} stroke={INK} strokeWidth="2.5" />
          <circle cx="13" cy="-24" r="17" fill={palette.shade} stroke={INK} strokeWidth="2.5" />
          <circle cx="0" cy="-35" r="22" fill={palette.mid} stroke={INK} strokeWidth="2.5" />
          <ellipse cx="-6" cy="-42" rx="13" ry="9" fill={palette.hi} />
        </>
      )}
    </g>
  );
}

/**
 * Hand-painted 2D Cel-Shaded Realm Panorama (3600×1000).
 * Harmonized with Lobby & Battlefield celTerrainBaker.ts palettes:
 *  - Đồng Xanh (0..1200): Cerulean-golden morning sky, faceted slate ridges, sunlit olive-sage rolling hills
 *  - Thung Lũng Sông (1200..2400): Warm golden amber afternoon, ochre hills, highland river & stone shoals
 *  - Cao Nguyên Pháo Đài (2400..3600): Royal indigo twilight, volcanic alpine peaks & glowing lava gorge
 */
function WorldMapArtwork() {
  return (
    <svg
      viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kr-ground" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#639448" />
          <stop offset="28%" stopColor="#52823B" />
          <stop offset="42%" stopColor="#7A9446" />
          <stop offset="56%" stopColor="#A69342" />
          <stop offset="69%" stopColor="#6E6656" />
          <stop offset="84%" stopColor="#4A4157" />
          <stop offset="100%" stopColor="#31283C" />
        </linearGradient>

        <linearGradient id="kr-sky-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3470BD" />
          <stop offset="22%" stopColor="#6AAAE0" />
          <stop offset="39%" stopColor="#A9C8C8" />
          <stop offset="53%" stopColor="#E0B98C" />
          <stop offset="68%" stopColor="#BA8373" />
          <stop offset="84%" stopColor="#584370" />
          <stop offset="100%" stopColor="#2C203D" />
        </linearGradient>

        <linearGradient id="kr-sky-horizon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCEEC4" stopOpacity="0" />
          <stop offset="65%" stopColor="#F7CB92" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FCEEC4" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="kr-sky-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="72%" stopColor="white" stopOpacity="0.78" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="kr-sky-mask">
          <rect x="0" y="0" width={WORLD_WIDTH} height="430" fill="url(#kr-sky-fade)" />
        </mask>

        <linearGradient id="kr-mtn-far" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5E7B94" />
          <stop offset="32%" stopColor="#557087" />
          <stop offset="52%" stopColor="#807D6A" />
          <stop offset="69%" stopColor="#62576E" />
          <stop offset="86%" stopColor="#483F57" />
          <stop offset="100%" stopColor="#322A3E" />
        </linearGradient>

        <linearGradient id="kr-mtn-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EEF3F7" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#8AA0B0" stopOpacity="0.06" />
        </linearGradient>

        <linearGradient id="kr-hill-mid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7BAA56" />
          <stop offset="28%" stopColor="#629146" />
          <stop offset="44%" stopColor="#A6AB4F" />
          <stop offset="58%" stopColor="#C2A24F" />
          <stop offset="70%" stopColor="#7A6D57" />
          <stop offset="84%" stopColor="#4E435C" />
          <stop offset="100%" stopColor="#3A2F47" />
        </linearGradient>

        <linearGradient id="kr-hill-fg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3E6B32" />
          <stop offset="32%" stopColor="#355E2D" />
          <stop offset="54%" stopColor="#6E6633" />
          <stop offset="70%" stopColor="#4A4240" />
          <stop offset="86%" stopColor="#31283B" />
          <stop offset="100%" stopColor="#231D2B" />
        </linearGradient>

        <linearGradient id="kr-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5BB5CE" />
          <stop offset="45%" stopColor="#2D82A6" />
          <stop offset="100%" stopColor="#1A5470" />
        </linearGradient>

        <linearGradient id="kr-lava" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FCE068" />
          <stop offset="46%" stopColor="#E86228" />
          <stop offset="100%" stopColor="#8F1E22" />
        </linearGradient>

        <linearGradient id="kr-sunbeam" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#FFF6C9" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FFF6C9" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Base Terrain & Atmospheric Sky */}
      <rect x="0" y="0" width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="url(#kr-ground)" />
      <rect x="0" y="0" width={WORLD_WIDTH} height="430" fill="url(#kr-sky-h)" mask="url(#kr-sky-mask)" />
      <rect x="0" y="130" width={WORLD_WIDTH} height="280" fill="url(#kr-sky-horizon)" />

      {/* Sun & Twilight Moon Orbs + Warm Sunbeams */}
      <ellipse cx="460" cy="142" rx="200" ry="160" fill="#FCEEC4" opacity="0.22" />
      <ellipse cx="460" cy="142" rx="54" ry="54" fill="#FFF7D6" opacity="0.78" />
      <polygon points="350,0 590,0 770,480 200,480" fill="url(#kr-sunbeam)" opacity="0.58" />
      <polygon points="1540,0 1760,0 1980,480 1380,480" fill="url(#kr-sunbeam)" opacity="0.34" />
      <ellipse cx="3160" cy="138" rx="145" ry="130" fill="#F29452" opacity="0.22" />
      <ellipse cx="3160" cy="138" rx="44" ry="44" fill="#FFDFA8" opacity="0.68" />

      {/* Distant Layered Foothill Mist Band */}
      <path
        d="M0 320 L155 162 L295 248 L495 122 L695 242 L820 155 L1080 258 L1275 138 L1510 248 L1610 120 L1765 118 L1975 248 L2205 132 L2425 245 L2585 108 L2760 242 L2945 86 L3155 240 L3355 76 L3520 218 L3600 168 L3600 420 L0 420 Z"
        fill="url(#kr-mtn-far)"
      />
      {/* Lit faceted mountain slopes */}
      <path d="M155 162 L102 280 L155 260 Z" fill="url(#kr-mtn-lit)" />
      <path d="M495 122 L420 260 L495 232 Z" fill="url(#kr-mtn-lit)" />
      <path d="M820 155 L758 265 L820 244 Z" fill="url(#kr-mtn-lit)" />
      <path d="M1275 138 L1200 268 L1275 246 Z" fill="url(#kr-mtn-lit)" />
      <path d="M1610 120 L1550 260 L1610 236 Z" fill="url(#kr-mtn-lit)" />
      <path d="M1765 118 L1695 265 L1765 238 Z" fill="url(#kr-mtn-lit)" />
      <path d="M2585 108 L2515 245 L2585 210 Z" fill="url(#kr-mtn-lit)" />
      <path d="M2945 86 L2865 242 L2945 205 Z" fill="url(#kr-mtn-lit)" />
      {/* Snow & Volcanic Ash Peak Caps */}
      <path d="M495 122 L462 166 L495 153 L530 168 Z" fill="#F0F5F8" opacity="0.72" />
      <path d="M1765 118 L1725 164 L1764 150 L1805 166 Z" fill="#F2EAD8" opacity="0.68" />
      <path d="M2585 108 L2542 152 L2584 140 L2625 154 Z" fill="#ECE6F4" opacity="0.76" />
      <path d="M2945 86 L2898 130 L2944 118 L2992 134 Z" fill="#ECE6F4" opacity="0.8" />
      <path d="M3355 76 L3306 126 L3355 114 L3406 130 Z" fill="#F7C59C" opacity="0.78" />

      {/* Organic Rolling Hills & Meadow Sunlight Plateaus */}
      <path
        d="M0 340 Q280 278 580 338 Q780 370 960 334 Q1240 284 1480 334 Q1720 376 1960 332 Q2260 280 2580 338 Q2920 385 3220 330 Q3440 288 3600 332 L3600 1000 L0 1000 Z"
        fill="url(#kr-hill-mid)"
        opacity="0.96"
      />
      {/* Soft sunlit grass/ochre contour patches */}
      <ellipse cx="320" cy="520" rx="260" ry="96" fill="#7FB058" opacity="0.45" />
      <ellipse cx="1050" cy="545" rx="240" ry="86" fill="#73A350" opacity="0.38" />
      <ellipse cx="1920" cy="525" rx="280" ry="98" fill="#C4A64E" opacity="0.36" />
      <ellipse cx="2680" cy="505" rx="260" ry="92" fill="#4E4459" opacity="0.36" />
      {/* Subtle valley cobblestone plaza around Stage 1 Village */}
      <ellipse cx="122" cy="535" rx="110" ry="85" fill="#9E9B63" opacity="0.35" />

      {/* Hand-inked Foreground Rolling Hills (drawn UNDER rivers/lava so water & magma stay vibrant to bottom edge!) */}
      <path
        d="M0 755 Q290 688 640 760 Q980 822 1340 742 Q1720 668 2100 765 Q2480 828 2890 738 Q3240 672 3600 748 L3600 1000 L0 1000 Z"
        fill="url(#kr-hill-fg)"
        opacity="0.72"
      />

      {/* 1. Meadow Brook Creek — snakes cleanly BETWEEN Stage 10 (740,640) and Stage 11 (809,465), crossing at (774.5,552.5) */}
      <path
        d="M718 285 C708 380, 712 435, 748 552 C784 670, 818 790, 822 1000 L884 1000 C880 790, 845 670, 804 552 C765 435, 762 380, 768 285 Z"
        fill="url(#kr-water)"
        stroke="#153047"
        strokeWidth="4.2"
        opacity="0.97"
      />
      {/* White waterfall stream & natural foaming splash arcs at mountain ridge */}
      <path d="M726 286 L760 286 L762 346 L722 346 Z" fill="#C7EEF5" opacity="0.68" />
      <path d="M712 346 Q742 362 772 346 Q742 336 712 346 Z" fill="#EBFBFD" opacity="0.88" />
      <path
        d="M744 426 C754 472, 766 512, 780 562 M808 665 C830 745, 848 835, 854 945"
        fill="none"
        stroke="#D8F6FC"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="18 26"
        opacity="0.84"
      />

      {/* 2. Valley River — snakes cleanly BETWEEN Stage 22 (1561,630) and Stage 23 (1629,475), crossing at (1595,552.5) */}
      <path
        d="M1516 280 C1510 380, 1516 445, 1564 552 C1612 662, 1656 790, 1648 1000 L1734 1000 C1744 790, 1692 662, 1632 552 C1584 445, 1582 380, 1592 280 Z"
        fill="url(#kr-water)"
        stroke="#153047"
        strokeWidth="4.8"
        opacity="0.97"
      />
      <path d="M1526 282 L1582 282 L1586 346 L1520 346 Z" fill="#CBEFF5" opacity="0.68" />
      <path d="M1508 346 Q1554 366 1598 346 Q1554 334 1508 346 Z" fill="#EBFBFD" opacity="0.86" />
      <path
        d="M1552 426 C1568 475, 1582 512, 1602 562 M1642 668 C1672 748, 1690 835, 1692 945"
        fill="none"
        stroke="#D8F6FC"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeDasharray="22 30"
        opacity="0.84"
      />

      {/* 3. Volcanic Lava Gorge — snakes cleanly BETWEEN Stage 45 (3133,530) and Stage 46 (3202,630), crossing at (3167.5,580) */}
      <path
        d="M3212 272 C3205 368, 3190 452, 3138 580 C3086 708, 3052 835, 3042 1000 L3118 1000 C3128 835, 3162 708, 3206 580 C3252 452, 3264 368, 3268 272 Z"
        fill="url(#kr-lava)"
        stroke="#261013"
        strokeWidth="4.6"
        opacity="0.96"
      />
      <path
        d="M3238 342 C3226 420, 3208 492, 3172 575 M3134 676 C3102 760, 3088 855, 3080 960"
        fill="none"
        stroke="#FFF0A8"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray="16 28"
        opacity="0.82"
      />

      {/* Irregular Jagged Cliff & Crag Outcrops concealing waterfall mouths (no floating oval eyes!) */}
      <g stroke={INK} strokeWidth="3.2" strokeLinejoin="round">
        {/* Meadow waterfall rocks */}
        <path d="M680 302 L704 252 L730 278 L724 306 Z" fill="#6F808F" />
        <path d="M756 306 L768 260 L796 276 L810 306 Z" fill="#5D6F7D" />
        {/* Valley twin-peaks waterfall rocks */}
        <path d="M1472 302 L1502 246 L1534 276 L1528 306 Z" fill="#827D6D" />
        <path d="M1578 306 L1594 250 L1628 274 L1644 306 Z" fill="#6B6759" />
        {/* Jagged Volcanic Ember Caldera Peak */}
        <path d="M3172 292 L3212 214 L3240 248 L3268 206 L3312 292 Z" fill="#3D3145" />
        <path d="M3212 214 L3240 248 L3268 206 L3258 278 L3222 278 Z" fill="#5C282B" />
        <path d="M3218 276 Q3240 264 3262 276 Q3248 294 3234 294 Z" fill="#FCE068" stroke="none" />
      </g>
    </svg>
  );
}

/** Exact Road-Aligned Bridges drawn strictly along the winding trail crossing midpoints */
function WorldMapBridges() {
  // Exact tangents of buildSmoothSvgPath(CHAPTER_1_STAGES) at the 3 crossings:
  // 1) Meadow 10->11 midpoint (774.5, 552.5): road rises from (755, 602) to (794, 503)
  // 2) Valley 22->23 midpoint (1595, 552.5): road rises from (1574, 596) to (1616, 509)
  // 3) Highland 45->46 midpoint (3167.5, 580): road descends from (3146, 549) to (3189, 611)
  const bridges = [
    {
      id: 'meadow-wood',
      d: 'M 753 606 L 796 499',
      shadow: 'rgba(12,26,36,0.34)',
      rail: '#6B401E',
      deck: '#9C693D',
      plank: '#5E3618',
      hi: '#C7925E',
      width: 44,
    },
    {
      id: 'valley-stone',
      d: 'M 1572 600 L 1618 505',
      shadow: 'rgba(12,26,36,0.36)',
      rail: '#787063',
      deck: '#B5AC9D',
      plank: '#7A7164',
      hi: '#DFD8CB',
      width: 48,
    },
    {
      id: 'lava-obsidian',
      d: 'M 3144 546 L 3191 614',
      shadow: 'rgba(28,8,8,0.46)',
      rail: '#3D323B',
      deck: '#5C4E59',
      plank: '#2C222A',
      hi: '#857380',
      width: 44,
    },
  ];

  return (
    <svg
      viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {bridges.map((b) => (
        <g key={b.id} fill="none" strokeLinecap="butt">
          {/* Drop shadow onto water/lava */}
          <path d={b.d} stroke={b.shadow} strokeWidth={b.width + 12} transform="translate(0, 7)" />
          {/* Heavy dark ink rail outline */}
          <path d={b.d} stroke={INK} strokeWidth={b.width + 10} />
          {/* Raised outer parapet rails */}
          <path d={b.d} stroke={b.rail} strokeWidth={b.width + 2} />
          {/* Inner bridge road deck */}
          <path d={b.d} stroke={INK} strokeWidth={b.width - 10} />
          <path d={b.d} stroke={b.deck} strokeWidth={b.width - 15} />
          {/* Crisp perpendicular planks / paving slabs */}
          <path
            d={b.d}
            stroke={b.plank}
            strokeWidth={b.width - 16}
            strokeDasharray="3.5 10"
          />
          {/* Subtle top sunlit center highlight */}
          <path d={b.d} stroke={b.hi} strokeWidth={4} opacity="0.45" />
        </g>
      ))}
    </svg>
  );
}

/** Crisp aspect-preserving SVG landmarks, clustered forest groves, wildflowers & village hamlets */
function WorldMapLandmarks() {
  // Natural overlapping groves clustered around foothills, valleys & foreground corners (never bowling-pin rows!)
  const groves: Array<[number, number, number, 'oak' | 'pine' | 'autumn' | 'blossom' | 'dark']> = [
    // Đồng Xanh clusters
    [48, 340, 1.05, 'pine'], [82, 315, 0.9, 'oak'], [148, 290, 0.98, 'blossom'],
    [358, 260, 0.96, 'oak'], [392, 292, 1.15, 'oak'], [438, 272, 0.88, 'blossom'],
    [605, 295, 1.02, 'pine'], [642, 270, 1.16, 'pine'], [686, 300, 0.85, 'oak'],
    [940, 278, 1.08, 'oak'], [982, 260, 1.18, 'pine'], [1028, 290, 0.92, 'blossom'],
    [1140, 285, 1.04, 'pine'], [1178, 268, 0.96, 'oak'],
    [195, 760, 1.18, 'oak'], [238, 795, 0.96, 'blossom'], [285, 745, 1.05, 'pine'],
    [455, 780, 1.12, 'oak'], [505, 815, 0.9, 'oak'], [565, 770, 1.04, 'blossom'],
    [906, 768, 1.12, 'pine'], [940, 798, 0.94, 'oak'], [985, 755, 1.15, 'oak'], [1028, 790, 0.92, 'pine'],
    [1110, 765, 1.14, 'pine'], [1160, 795, 0.96, 'oak'],
    // Thung Lũng Sông clusters
    [1275, 280, 1.04, 'pine'], [1315, 258, 1.16, 'autumn'], [1365, 290, 0.9, 'pine'],
    [1435, 275, 1.02, 'autumn'], [1695, 272, 1.12, 'autumn'], [1738, 295, 0.95, 'pine'],
    [1928, 276, 1.08, 'autumn'], [1968, 258, 1.15, 'pine'], [2015, 292, 0.94, 'autumn'],
    [2145, 280, 1.12, 'pine'], [2195, 260, 0.96, 'autumn'], [2280, 288, 1.02, 'pine'],
    [1318, 770, 1.15, 'autumn'], [1368, 800, 0.98, 'pine'], [1465, 780, 1.04, 'autumn'],
    [1835, 768, 1.16, 'pine'], [1882, 802, 0.96, 'autumn'], [2025, 755, 1.12, 'autumn'], [2075, 788, 0.96, 'pine'],
    [2235, 775, 1.1, 'pine'], [2278, 802, 0.94, 'autumn'],
    // Cao Nguyên Pháo Đài clusters
    [2445, 282, 1.04, 'dark'], [2488, 260, 1.16, 'dark'], [2532, 294, 0.88, 'pine'],
    [2675, 276, 1.12, 'dark'], [2718, 256, 0.98, 'dark'], [2855, 280, 1.06, 'dark'],
    [3010, 272, 1.14, 'dark'], [3058, 292, 0.92, 'dark'], [3128, 278, 1.04, 'dark'],
    [2465, 772, 1.15, 'dark'], [2512, 802, 0.96, 'dark'], [2665, 785, 1.08, 'dark'],
    [2712, 812, 0.92, 'dark'], [2905, 768, 1.12, 'dark'], [2952, 800, 0.95, 'dark'],
    [3318, 775, 1.16, 'dark'], [3372, 805, 0.96, 'dark'], [3485, 752, 1.12, 'dark'], [3538, 788, 0.98, 'dark'],
  ];

  // Scattered hand-painted bushes & tufts filling open pockets near the road
  const tufts: Array<[number, number, string]> = [
    [168, 375, '#4A7A36'], [488, 565, '#4A7A36'], [615, 668, '#3B662A'], [920, 622, '#4A7A36'], [1040, 415, '#4A7A36'],
    [1380, 442, '#7D7834'], [1465, 665, '#6B662C'], [1790, 608, '#7D7834'], [2010, 430, '#857332'], [2160, 682, '#6E612B'],
    [2585, 588, '#3B3442'], [2790, 428, '#3B3442'], [2940, 645, '#3B3442'], [3420, 625, '#3B3442'],
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Gently drifting layered clouds */}
      {[
        [240, 118, 1.05, '0s'],
        [780, 94, 1.25, '-7s'],
        [1420, 114, 1.0, '-14s'],
        [1980, 102, 1.18, '-3s'],
        [2720, 128, 0.92, '-11s'],
      ].map(([cx, cy, sc, delay], idx) => (
        <svg
          key={`cl-${idx}`}
          viewBox="0 0 180 80"
          className="kr-map-cloud absolute -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${(Number(cx) / WORLD_WIDTH) * 100}%`,
            top: `${(Number(cy) / WORLD_HEIGHT) * 100}%`,
            width: `${Math.round(135 * Number(sc))}px`,
            opacity: idx >= 4 ? 0.34 : 0.78,
            animationDelay: String(delay),
          }}
        >
          <ellipse cx="90" cy="54" rx="68" ry="16" fill="#EADEC7" opacity="0.55" />
          <ellipse cx="90" cy="50" rx="66" ry="17" fill="#FFFDF5" />
          <circle cx="64" cy="36" r="22" fill="#FFFDF5" />
          <circle cx="98" cy="27" r="28" fill="#FFFDF5" />
          <circle cx="128" cy="39" r="19" fill="#FFFDF5" />
        </svg>
      ))}

      {/* Starting Village Hamlet near Stage 1 (Twin cottages + fence + warm lit windows) */}
      <svg
        viewBox="-84 -68 168 106"
        className="absolute w-[112px] -translate-x-1/2 -translate-y-1/2 sm:w-[138px]"
        style={{ left: `${(104 / WORLD_WIDTH) * 100}%`, top: `${(710 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="24" rx="76" ry="14" fill="rgba(16,20,12,0.28)" />
        {/* Smaller side cottage */}
        <rect x="22" y="-12" width="38" height="32" rx="3" fill="#E8D6B0" stroke={INK} strokeWidth="3" />
        <path d="M16 -8 L41 -36 L66 -8 Z" fill="#B84B32" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="35" y="4" width="12" height="16" rx="2" fill="#6E4022" stroke={INK} strokeWidth="2.4" />
        {/* Main village hall */}
        <rect x="-54" y="-26" width="66" height="46" rx="4" fill="#F2E4C4" stroke={INK} strokeWidth="3.2" />
        <path d="M-64 -20 L-21 -60 L22 -20 Z" fill="#C43B32" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <rect x="-32" y="-2" width="18" height="22" rx="3" fill="#6E4022" stroke={INK} strokeWidth="2.8" />
        <circle cx="-42" cy="-6" r="5.5" fill="#FBE89E" stroke={INK} strokeWidth="2" />
        <circle cx="0" cy="-6" r="5.5" fill="#FBE89E" stroke={INK} strokeWidth="2" />
        {/* Chimney */}
        <rect x="0" y="-48" width="11" height="20" fill="#8C7E70" stroke={INK} strokeWidth="2.6" />
      </svg>

      {/* Animated Spinning Windmill in Đồng Xanh */}
      <svg
        viewBox="-55 -66 110 116"
        className="absolute w-[66px] -translate-x-1/2 -translate-y-1/2 sm:w-[88px]"
        style={{ left: `${(275 / WORLD_WIDTH) * 100}%`, top: `${(285 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="44" rx="34" ry="9" fill="rgba(16,20,12,0.28)" />
        <path d="M-20 42 L-11 -24 L11 -24 L20 42 Z" fill="#E3CCA0" stroke={INK} strokeWidth="3.2" />
        <path d="M-15 -24 L0 -42 L15 -24 Z" fill="#B5382B" stroke={INK} strokeWidth="3.2" />
        <g transform="translate(0, -14)">
          <g className="kr-windmill-spin">
            <rect x="-4.5" y="-45" width="9" height="90" rx="2" fill="#F7EDD6" stroke={INK} strokeWidth="2.4" />
            <rect x="-45" y="-4.5" width="90" height="9" rx="2" fill="#F7EDD6" stroke={INK} strokeWidth="2.4" />
          </g>
        </g>
        <circle cx="0" cy="-14" r="6.5" fill="#E3A634" stroke={INK} strokeWidth="2.4" />
      </svg>

      {/* Royal River Watchtower Keep in Thung Lũng Sông */}
      <svg
        viewBox="-76 -88 152 146"
        className="absolute w-[92px] -translate-x-1/2 -translate-y-1/2 sm:w-[116px]"
        style={{ left: `${(1855 / WORLD_WIDTH) * 100}%`, top: `${(268 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="46" rx="64" ry="13" fill="rgba(18,16,12,0.32)" />
        <rect x="-46" y="-8" width="24" height="54" fill="#BFB59F" stroke={INK} strokeWidth="3.2" />
        <rect x="22" y="-8" width="24" height="54" fill="#BFB59F" stroke={INK} strokeWidth="3.2" />
        <path d="M-50 -8 L-34 -34 L-18 -8 Z" fill="#2E6CB8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M18 -8 L34 -34 L50 -8 Z" fill="#2E6CB8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="-24" y="-32" width="48" height="78" rx="3" fill="#D4C9B4" stroke={INK} strokeWidth="3.4" />
        <path d="M-30 -30 L-30 -44 L-16 -44 L-16 -34 L-6 -34 L-6 -44 L6 -44 L6 -34 L16 -34 L16 -44 L30 -44 L30 -30 Z" fill="#B5A992" stroke={INK} strokeWidth="3" />
        <rect x="-8" y="14" width="16" height="32" rx="8" fill="#3B2B22" stroke={INK} strokeWidth="2.4" />
        <path d="M0 -44 L0 -76 L26 -64 L0 -52" fill="#2E6CB8" stroke={INK} strokeWidth="2.6" />
      </svg>

      {/* Mossy Ruined Archway & Campfire in Thung Lũng Sông */}
      <svg
        viewBox="-56 -56 112 80"
        className="absolute w-[64px] -translate-x-1/2 -translate-y-1/2 sm:w-[82px]"
        style={{ left: `${(2335 / WORLD_WIDTH) * 100}%`, top: `${(716 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="14" rx="44" ry="10" fill="rgba(14,14,12,0.3)" />
        <rect x="-32" y="-32" width="16" height="46" rx="2" fill="#918B82" stroke={INK} strokeWidth="2.8" />
        <rect x="14" y="-22" width="16" height="36" rx="2" fill="#7D7870" stroke={INK} strokeWidth="2.8" />
        <path d="M-38 -32 Q0 -50 36 -24 L28 -14 Q-2 -34 -28 -20 Z" fill="#ABA49A" stroke={INK} strokeWidth="2.6" />
        {/* Tiny warm campfire glow */}
        <path d="M-4 14 Q0 0 6 14 Z" fill="#F29432" stroke={INK} strokeWidth="1.6" />
      </svg>

      {/* Imposing Final Dark Citadel behind Stage 50 */}
      <svg
        viewBox="-116 -126 232 218"
        className="absolute w-[142px] -translate-x-1/2 -translate-y-1/2 sm:w-[188px]"
        style={{ left: `${(3470 / WORLD_WIDTH) * 100}%`, top: `${(280 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="72" rx="108" ry="20" fill="rgba(12,8,14,0.52)" />
        <rect x="-86" y="-24" width="26" height="96" fill="#322B3D" stroke={INK} strokeWidth="3.6" />
        <rect x="60" y="-24" width="26" height="96" fill="#322B3D" stroke={INK} strokeWidth="3.6" />
        <path d="M-92 -22 L-73 -66 L-54 -22 Z" fill="#781C28" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M54 -22 L73 -66 L92 -22 Z" fill="#781C28" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
        <rect x="-56" y="-44" width="32" height="116" fill="#3C344A" stroke={INK} strokeWidth="3.8" />
        <rect x="24" y="-44" width="32" height="116" fill="#3C344A" stroke={INK} strokeWidth="3.8" />
        <rect x="-28" y="-22" width="56" height="94" fill="#504461" stroke={INK} strokeWidth="3.8" />
        <path d="M-64 -42 L-40 -100 L-16 -42 Z" fill="#8E2230" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M16 -42 L40 -100 L64 -42 Z" fill="#8E2230" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-24 -22 L0 -90 L24 -22 Z" fill="#A82A38" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-15 72 L-15 32 A15 15 0 0 1 15 32 L15 72 Z" fill="#F09438" stroke={INK} strokeWidth="3.2" />
        <circle cx="-40" cy="-16" r="5" fill="#F7C948" />
        <circle cx="40" cy="-16" r="5" fill="#F7C948" />
        <circle cx="-73" cy="2" r="4" fill="#F7C948" />
        <circle cx="73" cy="2" r="4" fill="#F7C948" />
        <path d="M0 -90 L0 -114 L26 -104 L0 -94" fill="#E6B83C" stroke={INK} strokeWidth="2.4" />
      </svg>

      {/* Subtle Ground Bush Tufts tucked around the winding road */}
      {tufts.map(([x, y, col], idx) => (
        <svg
          key={`tf-${idx}`}
          viewBox="-24 -16 48 28"
          className="absolute w-[34px] -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(x / WORLD_WIDTH) * 100}%`, top: `${(y / WORLD_HEIGHT) * 100}%` }}
        >
          <ellipse cx="0" cy="6" rx="18" ry="6" fill="rgba(16,18,14,0.22)" />
          <circle cx="-8" cy="0" r="8" fill={col} stroke={INK} strokeWidth="2" />
          <circle cx="8" cy="1" r="7" fill={col} stroke={INK} strokeWidth="2" />
          <circle cx="0" cy="-4" r="9" fill={col} stroke={INK} strokeWidth="2" />
        </svg>
      ))}

      {/* Rich Overlapping Biome-Matched Tree Groves */}
      {groves.map(([x, y, s, variant], idx) => (
        <svg
          key={`tr-${idx}`}
          viewBox="-34 -76 68 88"
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${(x / WORLD_WIDTH) * 100}%`,
            top: `${(y / WORLD_HEIGHT) * 100}%`,
            width: `${Math.round(52 * s)}px`,
          }}
        >
          <TreeCluster variant={variant} />
        </svg>
      ))}
    </div>
  );
}

/**
 * Flagship Kingdom Rush-Style 50-Stage Winding Campaign World Map.
 * - Full-screen 100dvh interactive illustrated realm across 3 distinct biomes.
 * - Winding sandstone road with river bridges, drifting clouds, compass rose & citadel landmarks.
 * - Floating walnut-and-parchment Stage Briefing Card showing real monster thumbnails & instant launch.
 */
export function ChapterMapScreen({
  selectedStage,
  highestUnlocked = TOTAL_STAGES,
  onSelectStage,
  onOpenStagePreview,
  onBackToLobby,
}: ChapterMapScreenProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [activeZoneId, setActiveZoneId] = useState<ChapterZoneId>(getStageByNumber(selectedStage).zoneId);
  const [savedStars, setSavedStars] = useState<Record<number, number>>(() => loadStageStars());

  const safeHighest = Math.max(1, Math.min(TOTAL_STAGES, highestUnlocked));

  useEffect(() => {
    setSavedStars(loadStageStars());
    const layout = getResolvedMapLayout(Math.min(selectedStage, safeHighest));
    if (layout.modular) {
      prebakeModularStage(layout.modular, `stage-${selectedStage}`);
    }
  }, [selectedStage, safeHighest]);

  const trailPath = useMemo(() => buildSmoothSvgPath(CHAPTER_1_STAGES), []);
  const unlockedPath = useMemo(
    () => buildSmoothSvgPath(CHAPTER_1_STAGES.slice(0, safeHighest)),
    [safeHighest],
  );
  const currentStage = useMemo(() => getStageByNumber(selectedStage), [selectedStage]);
  const currentWavePlan = useMemo(() => getStageWavePlan(currentStage.stage), [currentStage.stage]);
  const currentPadCount = useMemo(
    () => getResolvedMapLayout(currentStage.stage).towerSlots.length,
    [currentStage.stage],
  );
  const isCurrentLocked = currentStage.stage > safeHighest;

  const uniqueEnemies = useMemo(() => {
    const keys: PixelEnemyKey[] = [];
    const seen = new Set<PixelEnemyKey>();
    for (const w of currentWavePlan.waves) {
      for (const g of w.groups) {
        if (!seen.has(g.enemyKey)) {
          seen.add(g.enemyKey);
          keys.push(g.enemyKey);
        }
      }
    }
    return keys.slice(0, 4);
  }, [currentWavePlan]);

  const enemyThumbs = useMemo(() => {
    if (typeof document === 'undefined') return {} as Partial<Record<PixelEnemyKey, string>>;
    const out: Partial<Record<PixelEnemyKey, string>> = {};
    for (const k of uniqueEnemies) {
      out[k] = getEnemyThumb64(k, 0);
    }
    return out;
  }, [uniqueEnemies]);

  const totalStars = useMemo(
    () => CHAPTER_1_STAGES.reduce((sum, s) => sum + (savedStars[s.stage] ?? 0), 0),
    [savedStars],
  );

  const zoneProgress = useMemo(() => {
    const counts: Record<ChapterZoneId, { cleared: number; total: number }> = {
      meadow: { cleared: 0, total: 0 },
      valley: { cleared: 0, total: 0 },
      highland: { cleared: 0, total: 0 },
    };
    for (const s of CHAPTER_1_STAGES) {
      counts[s.zoneId].total += 1;
      if ((savedStars[s.stage] ?? 0) > 0) counts[s.zoneId].cleared += 1;
    }
    return counts;
  }, [savedStars]);

  const scrollToStage = useCallback((stageNum: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    const node = getStageByNumber(stageNum);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetX = (node.x / WORLD_WIDTH) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, Math.min(maxScroll, targetX)), behavior });

    const btn = stripRef.current?.querySelector(`[data-jump-stage="${stageNum}"]`) as HTMLElement | null;
    btn?.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
  }, []);

  useEffect(() => {
    scrollToStage(selectedStage, 'auto');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard navigation on the map (Esc -> Lobby, Enter -> Start selected stage, Left/Right -> step stages)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playHudClickSound(true, 'soft');
        onBackToLobby();
      } else if (e.key === 'Enter' && !isCurrentLocked) {
        e.preventDefault();
        playHudClickSound(true, 'shield');
        onOpenStagePreview(currentStage.stage);
      } else if (e.key === 'ArrowLeft' && currentStage.stage > 1) {
        e.preventDefault();
        const prev = currentStage.stage - 1;
        onSelectStage(prev);
        scrollToStage(prev, 'smooth');
      } else if (e.key === 'ArrowRight' && currentStage.stage < TOTAL_STAGES) {
        e.preventDefault();
        const next = currentStage.stage + 1;
        onSelectStage(next);
        scrollToStage(next, 'smooth');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentStage.stage, isCurrentLocked, onBackToLobby, onOpenStagePreview, onSelectStage, scrollToStage]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth === 0) return;
    const centerLogicalX = ((el.scrollLeft + el.clientWidth / 2) / el.scrollWidth) * WORLD_WIDTH;
    setActiveZoneId(getZoneForScrollX(centerLogicalX).id);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const el = scrollRef.current;
    if (!el) return;
    dragState.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const el = scrollRef.current;
    if (!el) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 4) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handlePickStage = (node: StageNode) => {
    playHudClickSound(true, 'soft');
    onSelectStage(node.stage);
    scrollToStage(node.stage, 'smooth');
  };

  const handleStepStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, currentStage.stage + delta));
    if (next === currentStage.stage) return;
    playHudClickSound(true, 'soft');
    onSelectStage(next);
    scrollToStage(next, 'smooth');
  };

  const handleJumpZone = (zoneId: ChapterZoneId) => {
    const z = CHAPTER_ZONES.find((item) => item.id === zoneId);
    if (!z) return;
    playHudClickSound(true, 'soft');
    const targetStage =
      safeHighest >= z.startStage && safeHighest <= z.endStage
        ? safeHighest
        : Math.round((z.startStage + z.endStage) / 2);
    scrollToStage(targetStage, 'smooth');
  };

  const diffColor =
    currentStage.difficulty === 'Trùm'
      ? '#C9322C'
      : currentStage.difficulty === 'Khó' || currentStage.difficulty === 'Tinh anh'
        ? '#B85A14'
        : currentStage.difficulty === 'Vừa'
          ? '#966A0D'
          : '#2A7830';

  return (
    <main
      className="screen-lock select-none bg-[#233326]"
      data-testid="chapter-map-screen"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-Viewport Panoramic 50-Stage Winding World */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Top Walnut & Brass Navigation Bar */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-2.5 py-2 sm:px-4 sm:py-2.5"
          style={{
            background: 'linear-gradient(180deg, rgba(20, 14, 14, 0.72) 0%, rgba(20, 14, 14, 0) 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'soft');
              onBackToLobby();
            }}
            className="btn-royal-parchment pointer-events-auto inline-flex h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold whitespace-nowrap sm:h-[40px] sm:px-4 sm:text-sm"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="#2e1b0f"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hidden sm:inline">Sảnh chính</span>
            <span className="sm:hidden">Sảnh</span>
          </button>

          {/* Interactive Biome Region Tabs */}
          <div className="pointer-events-auto flex min-w-0 items-center gap-1 overflow-x-auto rounded-xl border-2 border-[#1d151b] bg-[#2a1d17]/92 p-0.5 shadow-lg">
            {CHAPTER_ZONES.map((z) => {
              const isActive = activeZoneId === z.id;
              const prog = zoneProgress[z.id];
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => handleJumpZone(z.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-[10px] font-extrabold transition-colors sm:px-3.5 sm:text-xs ${
                    isActive
                      ? 'bg-gradient-to-b from-[#F9DC75] to-[#D99420] text-[#261408] shadow-[inset_0_1.5px_0_#FFF8CC]'
                      : 'text-[#E8D9BD] hover:bg-white/10'
                  }`}
                >
                  <span className="sm:hidden">
                    {z.id === 'highland' ? 'Pháo Đài' : z.id === 'valley' ? 'Sông' : 'Đồng'}
                  </span>
                  <span className="hidden sm:inline">
                    {z.name} · {prog.cleared}/{prog.total}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto flex h-[36px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#1d151b] bg-[#2a1d17]/95 px-2.5 text-xs font-extrabold text-[#FBE69A] shadow-lg whitespace-nowrap sm:h-[40px] sm:px-3.5 sm:text-sm">
            <MapStar filled className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </div>
        </header>

        {/* Cartographic Compass Rose */}
        <CompassRose />

        {/* Left / Right Smooth Pan Buttons */}
        <button
          type="button"
          aria-label="Cuộn bản đồ sang trái"
          onClick={() => scrollRef.current?.scrollBy({ left: -560, behavior: 'smooth' })}
          className="btn-royal-iron absolute top-[44%] left-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full sm:h-11 sm:w-11"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="#fff2cf" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Cuộn bản đồ sang phải"
          onClick={() => scrollRef.current?.scrollBy({ left: 560, behavior: 'smooth' })}
          className="btn-royal-iron absolute top-[44%] right-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full sm:h-11 sm:w-11"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="#fff2cf" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Horizontal Panoramic World Scroller */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="h-full w-full cursor-grab overflow-x-auto overflow-y-hidden active:cursor-grabbing"
          style={{ scrollbarWidth: 'none' }}
        >
          <div className="relative h-full min-w-[2700px] sm:min-w-[3200px] lg:min-w-[3600px]">
            <WorldMapArtwork />
            <WorldMapLandmarks />

            {/* Wooden Carved Region Signposts planted into the horizon */}
            {CHAPTER_ZONES.map((zone) => {
              const centerPct = (((zone.xStart + zone.xEnd) / 2) / WORLD_WIDTH) * 100;
              return (
                <div
                  key={zone.id}
                  aria-hidden="true"
                  style={{ left: `${centerPct}%`, top: '16%' }}
                  className="kr-zone-plaque pointer-events-none absolute z-10 flex -translate-x-1/2 flex-col items-center"
                >
                  <div className="relative z-10 rounded-lg border-[2.5px] border-[#1d151b] bg-gradient-to-b from-[#664631] to-[#362318] px-4 py-1 text-[11px] font-black tracking-wide text-[#FBE8A0] shadow-[inset_0_1.5px_0_rgba(255,235,175,0.28),0_3px_0_#1d151b] sm:px-5 sm:py-1.5 sm:text-xs">
                    {zone.name} · Màn {zone.startStage}–{zone.endStage}
                  </div>
                  <div className="-mt-[1px] h-5 w-2 border-x-[2px] border-b-[2px] border-[#1d151b] bg-gradient-to-b from-[#5E402B] to-[#332116] sm:h-6" />
                  <div className="-mt-[3px] h-2 w-7 rounded-full bg-[#1d151b]/35 blur-[1px]" />
                </div>
              );
            })}

            {/* Winding Hand-Inked Sandstone Adventure Road + Radiant Unlocked Trail */}
            <svg
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d={trailPath}
                fill="none"
                stroke="#182218"
                strokeWidth="34"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.3"
                transform="translate(0, 8)"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#2A1C16"
                strokeWidth="28"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#C99A5D"
                strokeWidth="20"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#E8C68E"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#FFF6DB"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="10 18"
                opacity="0.86"
              />
              {safeHighest > 1 ? (
                <path
                  d={unlockedPath}
                  fill="none"
                  stroke="#F7C948"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray="14 14"
                  opacity="0.95"
                />
              ) : null}
            </svg>

            <WorldMapBridges />

            {/* Stage Medallion Nodes (1 -> 50) */}
            {CHAPTER_1_STAGES.map((node) => {
              const isSelected = node.stage === selectedStage;
              const isLocked = node.stage > safeHighest;
              const isCurrentFrontier = node.stage === safeHighest;
              const stars = savedStars[node.stage] ?? 0;
              const isCompleted = stars > 0;
              const leftPct = (node.x / WORLD_WIDTH) * 100;
              const topPct = (node.y / WORLD_HEIGHT) * 100;

              return (
                <button
                  key={node.stage}
                  type="button"
                  data-map-stage={node.stage}
                  onClick={() => handlePickStage(node)}
                  aria-label={`Màn ${node.stage}${node.isBoss ? ' (Trùm)' : ''}${isLocked ? ' (Đang khóa)' : ''}`}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform duration-150 hover:z-30 hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#FFF3A8] ${
                    isSelected ? 'z-30 scale-115' : isCurrentFrontier ? 'z-20' : 'z-10'
                  }`}
                >
                  {/* Waving Frontier Pennant Flag */}
                  {isCurrentFrontier && !node.isBoss ? (
                    <div className="kr-map-flag pointer-events-none mb-0.5 rounded-md border border-[#1d151b] bg-gradient-to-b from-[#66BD55] to-[#2C7329] px-1.5 py-[1px] text-[8.5px] font-black text-[#FFFDF5] shadow">
                      TIẾP
                    </div>
                  ) : null}

                  {node.isBoss ? <MapBossCrest isFinal={node.stage === TOTAL_STAGES} /> : null}

                  <div className="relative flex items-center justify-center">
                    {(isCurrentFrontier || isSelected) && !isLocked ? (
                      <span
                        aria-hidden="true"
                        className={`kr-map-pulse pointer-events-none absolute -inset-2 rounded-full border-[3px] ${
                          isSelected ? 'border-[#FFF1A8]' : 'border-[#8CF086]'
                        }`}
                      />
                    ) : null}

                    <div
                      className={`relative flex items-center justify-center rounded-full border-[3px] font-black tabular-nums transition-shadow ${
                        node.isBoss
                          ? 'h-11 w-11 text-sm sm:h-12 sm:w-12 sm:text-base'
                          : isCurrentFrontier
                            ? 'h-10 w-10 text-sm sm:h-11 sm:w-11 sm:text-base'
                            : 'h-9 w-9 text-xs sm:h-10 sm:w-10 sm:text-sm'
                      } ${
                        isSelected
                          ? 'border-[#FFF7D1] text-[#281408]'
                          : isLocked
                            ? 'border-[#2D2520] text-[#F3EAD8]'
                            : node.isBoss
                              ? 'border-[#251010] text-[#FFF6E0]'
                              : isCompleted
                                ? 'border-[#12223A] text-[#FFFDF5]'
                                : 'border-[#142C15] text-[#FFFDF5]'
                      }`}
                      style={{
                        background: isSelected
                          ? 'linear-gradient(180deg, #FFE882 0%, #E8A622 58%, #B06A0D 100%)'
                          : isLocked
                            ? node.isBoss
                              ? 'linear-gradient(180deg, #9C625E 0%, #633B3B 100%)'
                              : 'linear-gradient(180deg, #9B907E 0%, #6B6154 100%)'
                            : node.isBoss
                              ? 'linear-gradient(180deg, #E3574F 0%, #AD2524 58%, #701216 100%)'
                              : isCompleted
                                ? 'linear-gradient(180deg, #5BA4E3 0%, #2B6EB5 58%, #18427A 100%)'
                                : 'linear-gradient(180deg, #68C456 0%, #348832 58%, #1F5921 100%)',
                        boxShadow: isSelected
                          ? 'inset 0 2.5px 0 #FFFBD6, 0 0 18px rgba(247,201,72,0.8), 0 4px 0 #1d151b'
                          : isLocked
                            ? 'inset 0 2px 0 rgba(255,248,232,0.32), 0 3px 0 #1d151b, 0 5px 10px rgba(0,0,0,0.28)'
                            : 'inset 0 2px 0 rgba(255,255,255,0.4), 0 4px 0 #1d151b, 0 6px 12px rgba(0,0,0,0.34)',
                      }}
                    >
                      {node.isBoss ? (
                        <span className="flex flex-col items-center leading-none">
                          <MapSkullMini className="h-2.5 w-2.5 -mb-0.5 opacity-90" />
                          <span className={isLocked ? 'opacity-90' : ''}>{node.stage}</span>
                        </span>
                      ) : (
                        <span className={isLocked ? 'drop-shadow-[0_1px_1px_rgba(29,21,27,0.75)]' : ''}>
                          {node.stage}
                        </span>
                      )}
                      {isLocked ? (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#1d151b] bg-[#3E352F] shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                        >
                          <MapLock className="h-2.5 w-2.5" />
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Crisp 3-Star Pedestal Row */}
                  <div className="mt-0.5 flex items-center gap-[1px] rounded-full bg-[#1a1312]/78 px-1 py-[1px]">
                    {[1, 2, 3].map((idx) => (
                      <MapStar key={idx} filled={idx <= stars} className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Flagship Walnut & Parchment Stage Briefing Footer Dock */}
      <footer
        className="relative z-30 flex shrink-0 flex-col gap-1.5 border-t-[3px] border-[#1d151b] px-2.5 py-2 sm:gap-2 sm:px-4 sm:py-2.5"
        style={{
          background: 'linear-gradient(180deg, #4A3325 0%, #271A13 100%)',
          boxShadow: 'inset 0 2px 0 rgba(247,219,156,0.22)',
        }}
      >
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Selected Stage Parchment Briefing Card */}
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border-2 border-[#1d151b] bg-gradient-to-b from-[#F8EDD4] to-[#E6D1A6] px-2 py-1.5 text-[#2C1B10] shadow-[inset_0_1.5px_0_#FFF9EB] sm:max-w-[650px] sm:gap-3 sm:px-3 sm:py-2">
            {/* Step Prev / Next arrows */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Màn trước"
                disabled={currentStage.stage <= 1}
                onClick={() => handleStepStage(-1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#1d151b] bg-[#D9BC86] text-[#2B190E] transition-transform hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Màn sau"
                disabled={currentStage.stage >= TOTAL_STAGES}
                onClick={() => handleStepStage(1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#1d151b] bg-[#D9BC86] text-[#2B190E] transition-transform hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {/* Clean unboxed stage title & metadata */}
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-baseline gap-1.5 truncate">
                <span className="text-sm font-black text-[#26160B] sm:text-base">
                  Màn {currentStage.stage}
                  {currentStage.isBoss ? ' · Trùm' : ''}
                </span>
                <span className="text-[11px] font-extrabold" style={{ color: diffColor }}>
                  {currentStage.difficulty}
                </span>
              </div>
              <div className="truncate text-[10.5px] font-semibold text-[#5C412B] tabular-nums sm:text-xs">
                {currentStage.biomeLabel} · {currentWavePlan.waves.length} đợt · {currentPadCount} ô · {currentWavePlan.startingGold} vàng
              </div>
            </div>

            {/* Real Painted Enemy Previews (desktop/tablet) */}
            <div className="hidden shrink-0 items-center gap-1 md:flex" aria-label="Quái xuất hiện">
              {uniqueEnemies.map((ek) => (
                <div
                  key={ek}
                  title={ENEMY_ARCHETYPES[ek].label}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8E7047] bg-[#36261B]/12"
                >
                  {enemyThumbs[ek] ? (
                    <img
                      src={enemyThumbs[ek]}
                      alt={ENEMY_ARCHETYPES[ek].label}
                      draggable={false}
                      className="h-9 w-9 object-contain"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* Dominant Forest-Emerald Launch Button */}
          <button
            type="button"
            disabled={isCurrentLocked}
            data-map-play-stage={currentStage.stage}
            onClick={() => {
              if (isCurrentLocked) return;
              playHudClickSound(true, 'shield');
              onOpenStagePreview(currentStage.stage);
            }}
            className="btn-royal-emerald inline-flex h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-xs font-black whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55 sm:h-[52px] sm:px-6 sm:text-sm"
          >
            {isCurrentLocked ? (
              <>
                <MapLock className="h-4 w-4" />
                <span>Thắng Màn {currentStage.stage - 1}</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path d="M7 5l12 7-12 7V5z" fill="#fffdf5" stroke="#143a13" strokeWidth="2" strokeLinejoin="round" />
                </svg>
                <span>VÀO TRẬN · MÀN {currentStage.stage}</span>
              </>
            )}
          </button>
        </div>

        {/* Quick 1..50 Stage Ribbon */}
        <div
          ref={stripRef}
          className="flex min-w-0 items-center gap-1 overflow-x-auto py-0.5 pr-4"
          style={{
            scrollbarWidth: 'none',
            maskImage: 'linear-gradient(90deg, transparent 0, black 8px, black calc(100% - 28px), transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 0, black 8px, black calc(100% - 28px), transparent 100%)',
          }}
        >
          {CHAPTER_1_STAGES.map((node) => {
            const active = node.stage === selectedStage;
            const locked = node.stage > safeHighest;
            const hasStars = (savedStars[node.stage] ?? 0) > 0;
            return (
              <button
                key={node.stage}
                type="button"
                data-jump-stage={node.stage}
                onClick={() => handlePickStage(node)}
                className={`flex h-7 min-w-[28px] shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 px-1 text-[11px] font-extrabold tabular-nums transition-transform active:scale-95 ${
                  active
                    ? 'border-[#FFF7D1] bg-gradient-to-b from-[#FFE678] to-[#D9941B] text-[#281508]'
                    : locked
                      ? node.isBoss
                        ? 'border-[#2D1A1A] bg-[#5C3D3D] text-[#E6CBC5]'
                        : 'border-[#2A221E] bg-[#52473E] text-[#D8CCC0]'
                      : node.isBoss
                        ? 'border-[#250e0e] bg-gradient-to-b from-[#D94F48] to-[#941D20] text-[#FFF6E2]'
                        : hasStars
                          ? 'border-[#12223A] bg-gradient-to-b from-[#5598D9] to-[#24599E] text-[#FFFDF5]'
                          : 'border-[#1d151b] bg-[#594132] text-[#F5E7CB]'
                }`}
              >
                {node.stage}
              </button>
            );
          })}
        </div>
      </footer>
    </main>
  );
}
