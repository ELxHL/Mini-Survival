import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadStageStars } from '../game/campaignWaves';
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
import { getResolvedMapLayout } from '../game/realCampaignData';
import { playHudClickSound } from '../hud/soundFx';

interface ChapterMapScreenProps {
  selectedStage: number;
  highestUnlocked?: number;
  onSelectStage: (stage: number) => void;
  onOpenStagePreview: (stage: number) => void;
  onBackToLobby: () => void;
}

/* ── Pure-code Smooth SVG Icons (zero pixel art) ── */
function MapStar({ filled, className = 'h-3 w-3' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.4l2.86 5.8 6.4.93-4.63 4.51 1.09 6.38L12 17.01l-5.72 3.01 1.09-6.38L2.74 9.13l6.4-.93L12 2.4z"
        fill={filled ? '#ffd84d' : '#3a2c24'}
        stroke="#1b110c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {filled ? (
        <path d="M12 5.2l1.6 3.3 3.6.5-2.6 2.5-.6-3.7-2-2.6z" fill="#fff7b8" opacity="0.7" />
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
        stroke="#d6cbb8"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <rect x="5" y="10.5" width="14" height="10.5" rx="2.5" fill="#7c736b" stroke="#1d1410" strokeWidth="2" />
      <circle cx="12" cy="15.5" r="1.7" fill="#231915" />
    </svg>
  );
}

function MapBossCrest({ isFinal }: { isFinal: boolean }) {
  return (
    <svg
      viewBox="0 0 36 26"
      className={`pointer-events-none -mb-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)] ${
        isFinal ? 'h-6 w-8' : 'h-4.5 w-6'
      }`}
      aria-hidden="true"
    >
      <path
        d="M3 20L6 6l6.5 6L18 3l5.5 9L30 6l3 14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        fill={isFinal ? '#ffcf38' : '#f5b832'}
        stroke="#22120b"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="14" r="3.2" fill="#e63038" stroke="#22120b" strokeWidth="1.4" />
      <circle cx="10" cy="16" r="1.7" fill="#72ecff" stroke="#22120b" strokeWidth="1" />
      <circle cx="26" cy="16" r="1.7" fill="#72ecff" stroke="#22120b" strokeWidth="1" />
    </svg>
  );
}

function MapSkullMini({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5C7 2.5 3.5 6.1 3.5 10.6c0 2.8 1.3 5 3.2 6.3V20a1.5 1.5 0 0 0 1.5 1.5h7.6a1.5 1.5 0 0 0 1.5-1.5v-3.1c1.9-1.3 3.2-3.5 3.2-6.3 0-4.5-3.5-8.1-8.5-8.1z"
        fill="#fff2de"
        stroke="#2b1210"
        strokeWidth="2"
      />
      <circle cx="8.8" cy="11.2" r="2.1" fill="#3a0d12" />
      <circle cx="15.2" cy="11.2" r="2.1" fill="#3a0d12" />
      <path d="M11 14.5h2l-1 1.8z" fill="#3a0d12" />
    </svg>
  );
}

function TreeCluster({
  x,
  y,
  scale = 1,
  variant = 'oak',
}: {
  x: number;
  y: number;
  scale?: number;
  variant?: 'oak' | 'pine' | 'autumn' | 'dark';
}) {
  const palette =
    variant === 'pine'
      ? { trunk: '#59371e', shade: '#1e4d37', mid: '#2f6e49', hi: '#5aa069' }
      : variant === 'autumn'
        ? { trunk: '#59341d', shade: '#9e3e1c', mid: '#d46a22', hi: '#f4ae42' }
        : variant === 'dark'
          ? { trunk: '#3a221d', shade: '#2c2233', mid: '#44324d', hi: '#6a4b6e' }
          : { trunk: '#613c1f', shade: '#27592c', mid: '#428a3d', hi: '#7ec957' };

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="4" rx="22" ry="6" fill="rgba(16,20,14,0.28)" />
      {variant === 'pine' || variant === 'dark' ? (
        <>
          <rect x="-4" y="-12" width="8" height="16" rx="2" fill={palette.trunk} stroke="#1d130e" strokeWidth="2.2" />
          <path d="M-24 -6 L0 -42 L24 -6 Z" fill={palette.shade} stroke="#1d130e" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M-20 -22 L0 -58 L20 -22 Z" fill={palette.mid} stroke="#1d130e" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M-15 -38 L0 -70 L15 -38 Z" fill={palette.hi} stroke="#1d130e" strokeWidth="2.4" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <rect x="-5" y="-18" width="10" height="22" rx="2.5" fill={palette.trunk} stroke="#1d130e" strokeWidth="2.4" />
          <circle cx="-12" cy="-26" r="18" fill={palette.shade} stroke="#1d130e" strokeWidth="2.6" />
          <circle cx="13" cy="-24" r="17" fill={palette.shade} stroke="#1d130e" strokeWidth="2.6" />
          <circle cx="0" cy="-35" r="22" fill={palette.mid} stroke="#1d130e" strokeWidth="2.6" />
          <ellipse cx="-6" cy="-42" rx="13" ry="9" fill={palette.hi} />
        </>
      )}
    </g>
  );
}

/**
 * Pure-code 2D Cel-Shaded Fantasy Realm Panorama (3600×1000).
 * Seamless horizontal gradients & curved mountain/hill horizons (ZERO vertical seams!).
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
          <stop offset="0%" stopColor="#6eb352" />
          <stop offset="28%" stopColor="#5aa34d" />
          <stop offset="40%" stopColor="#779e59" />
          <stop offset="56%" stopColor="#9f9b58" />
          <stop offset="68%" stopColor="#6e6f5c" />
          <stop offset="82%" stopColor="#57475e" />
          <stop offset="100%" stopColor="#3f3149" />
        </linearGradient>

        <linearGradient id="kr-sky-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#72c7f5" />
          <stop offset="32%" stopColor="#8ed4f5" />
          <stop offset="52%" stopColor="#c4d6c8" />
          <stop offset="68%" stopColor="#d49e8a" />
          <stop offset="84%" stopColor="#745180" />
          <stop offset="100%" stopColor="#463159" />
        </linearGradient>
        <linearGradient id="kr-sky-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="68%" stopColor="white" stopOpacity="0.6" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="kr-sky-mask">
          <rect x="0" y="0" width={WORLD_WIDTH} height="430" fill="url(#kr-sky-fade)" />
        </mask>

        <linearGradient id="kr-mtn-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#67a675" />
          <stop offset="34%" stopColor="#5f9c6d" />
          <stop offset="54%" stopColor="#8c8c6d" />
          <stop offset="70%" stopColor="#6f627d" />
          <stop offset="86%" stopColor="#554466" />
          <stop offset="100%" stopColor="#3f304f" />
        </linearGradient>

        <linearGradient id="kr-hill-main" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8ed45f" />
          <stop offset="28%" stopColor="#72be54" />
          <stop offset="44%" stopColor="#b9be62" />
          <stop offset="58%" stopColor="#d9aa5b" />
          <stop offset="71%" stopColor="#8c7864" />
          <stop offset="84%" stopColor="#5a4966" />
          <stop offset="100%" stopColor="#473854" />
        </linearGradient>

        <linearGradient id="kr-hill-fg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#437d3a" />
          <stop offset="34%" stopColor="#3a6e39" />
          <stop offset="54%" stopColor="#6a693f" />
          <stop offset="70%" stopColor="#494542" />
          <stop offset="86%" stopColor="#332b3d" />
          <stop offset="100%" stopColor="#261f30" />
        </linearGradient>

        <linearGradient id="kr-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#70d8fa" />
          <stop offset="45%" stopColor="#2f9cd4" />
          <stop offset="100%" stopColor="#1b6aa3" />
        </linearGradient>
        <linearGradient id="kr-lava" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd559" />
          <stop offset="52%" stopColor="#f26b29" />
          <stop offset="100%" stopColor="#a82228" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="url(#kr-ground)" />
      <rect x="0" y="0" width={WORLD_WIDTH} height="430" fill="url(#kr-sky-h)" mask="url(#kr-sky-mask)" />

      <ellipse cx="480" cy="145" rx="140" ry="140" fill="#fff5b8" opacity="0.22" />
      <ellipse cx="480" cy="145" rx="52" ry="52" fill="#fff8d4" opacity="0.72" />
      <ellipse cx="3160" cy="138" rx="110" ry="110" fill="#ff9e5a" opacity="0.2" />
      <ellipse cx="3160" cy="138" rx="44" ry="44" fill="#ffe1b0" opacity="0.62" />

      <path
        d="M0 305 Q190 165 390 265 Q610 120 860 250 Q1080 175 1300 270 Q1540 125 1780 255 Q2040 115 2290 255 Q2440 175 2560 115 L2730 245 L2930 92 L3140 248 L3340 82 L3510 220 L3600 170 L3600 420 L0 420 Z"
        fill="url(#kr-mtn-grad)"
      />
      <path d="M2560 115 L2520 152 L2558 143 L2595 154 Z" fill="#ece4f5" opacity="0.76" />
      <path d="M2930 92 L2884 134 L2928 124 L2975 138 Z" fill="#ece4f5" opacity="0.78" />
      <path d="M3340 82 L3290 130 L3338 118 L3388 134 Z" fill="#f7c8a0" opacity="0.76" />

      <path
        d="M0 355 Q310 285 650 350 Q990 400 1330 345 Q1670 285 2020 355 Q2360 405 2720 345 Q3100 280 3600 340 L3600 1000 L0 1000 Z"
        fill="url(#kr-hill-main)"
        opacity="0.92"
      />

      {/* Little creek flowing cleanly from rounded mountain spring */}
      <path
        d="M785 352 C760 445, 835 505, 795 585 C740 680, 665 620, 600 715 C540 800, 645 875, 610 1000 L705 1000 C735 865, 635 800, 685 730 C730 665, 815 690, 875 590 C915 510, 835 435, 845 352 Z"
        fill="url(#kr-water)"
        stroke="#1d5678"
        strokeWidth="3.5"
        opacity="0.82"
      />
      <ellipse cx="815" cy="352" rx="46" ry="16" fill="#5cc6ee" stroke="#1d5678" strokeWidth="3.2" />

      {/* Valley river flowing cleanly from sunlit highland lagoon */}
      <path
        d="M1418 354 C1462 448, 1605 478, 1535 628 C1465 768, 1670 845, 1605 1000 L1780 1000 C1840 845, 1625 768, 1695 628 C1765 478, 1615 448, 1522 354 Z"
        fill="url(#kr-water)"
        stroke="#194466"
        strokeWidth="5"
        opacity="0.94"
      />
      <ellipse cx="1470" cy="354" rx="68" ry="20" fill="#63ccf2" stroke="#194466" strokeWidth="4" />
      <path
        d="M1488 402 C1520 452, 1625 502, 1590 584 M1568 688 C1548 755, 1665 825, 1682 935"
        fill="none"
        stroke="#e0f7ff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="24 32"
        opacity="0.85"
      />

      {/* Volcanic Lava River flowing out of a glowing caldera crater */}
      <path
        d="M3085 1000 C3135 855, 3025 745, 3148 640 C3245 555, 3295 450, 3255 362 L3308 362 C3368 468, 3308 575, 3212 660 C3108 755, 3208 865, 3168 1000 Z"
        fill="url(#kr-lava)"
        stroke="#2c1214"
        strokeWidth="4"
        opacity="0.9"
      />
      <ellipse cx="3282" cy="362" rx="58" ry="20" fill="#3a232b" stroke="#1c0d11" strokeWidth="4.5" />
      <ellipse cx="3282" cy="362" rx="38" ry="12" fill="#ff9e38" />
      <ellipse cx="3282" cy="360" rx="22" ry="6.5" fill="#ffe67a" />

      {/* Seamless Foreground Contour Band */}
      <path
        d="M0 735 Q310 660 690 745 Q1060 820 1380 730 Q1760 645 2150 755 Q2500 825 2890 725 Q3240 650 3600 735 L3600 1000 L0 1000 Z"
        fill="url(#kr-hill-fg)"
        opacity="0.58"
      />
      <path
        d="M0 825 Q460 760 940 845 Q1440 910 1960 805 Q2460 720 3040 820 Q3360 870 3600 805 L3600 1000 L0 1000 Z"
        fill="#1a181e"
        opacity="0.28"
      />
    </svg>
  );
}

/** Non-distorted crisp HTML-positioned SVG landmarks & trees (immune to viewport aspect stretching!) */
function WorldMapLandmarks() {
  const trees: Array<[number, number, number, 'oak' | 'pine' | 'autumn' | 'dark']> = [
    [165, 290, 0.92, 'oak'], [420, 275, 1.08, 'oak'], [585, 285, 0.88, 'oak'], [925, 272, 1.05, 'oak'], [1085, 285, 0.92, 'oak'],
    [240, 760, 1.1, 'oak'], [440, 780, 1.0, 'oak'], [765, 765, 1.12, 'oak'], [965, 755, 0.96, 'oak'], [1165, 780, 1.05, 'oak'],
    [1285, 285, 0.96, 'pine'], [1535, 278, 1.02, 'autumn'], [1725, 280, 1.06, 'pine'],
    [2040, 270, 1.1, 'autumn'], [2210, 285, 0.94, 'pine'],
    [1340, 765, 1.06, 'autumn'], [1840, 770, 1.1, 'pine'], [2050, 752, 1.02, 'autumn'], [2260, 775, 1.06, 'pine'],
    [2460, 285, 0.96, 'dark'], [2645, 268, 1.1, 'dark'], [2865, 280, 1.02, 'dark'], [3095, 272, 1.05, 'dark'],
    [2540, 765, 1.08, 'dark'], [2790, 780, 1.04, 'dark'], [2990, 758, 0.96, 'dark'], [3340, 770, 1.1, 'dark'],
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {[
        [240, 120, 1.05], [760, 95, 1.2], [1420, 118, 0.95], [1980, 102, 1.15], [2720, 130, 0.9],
      ].map(([cx, cy, sc], idx) => (
        <svg
          key={`cl-${idx}`}
          viewBox="0 0 180 80"
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${(cx / WORLD_WIDTH) * 100}%`,
            top: `${(cy / WORLD_HEIGHT) * 100}%`,
            width: `${Math.round(130 * sc)}px`,
            opacity: idx >= 4 ? 0.36 : 0.72,
          }}
        >
          <ellipse cx="90" cy="52" rx="68" ry="18" fill="#fffdf5" />
          <circle cx="64" cy="38" r="22" fill="#fffdf5" />
          <circle cx="98" cy="28" r="28" fill="#fffdf5" />
          <circle cx="128" cy="40" r="19" fill="#fffdf5" />
        </svg>
      ))}

      <svg
        viewBox="-48 -60 96 92"
        className="absolute w-[54px] -translate-x-1/2 -translate-y-1/2 sm:w-[68px]"
        style={{ left: `${(92 / WORLD_WIDTH) * 100}%`, top: `${(715 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="18" rx="42" ry="11" fill="rgba(16,20,12,0.28)" />
        <rect x="-26" y="-22" width="52" height="38" rx="4" fill="#f5e6c4" stroke="#22140d" strokeWidth="3.5" />
        <path d="M-34 -18 L0 -52 L34 -18 Z" fill="#c93b2f" stroke="#22140d" strokeWidth="3.5" strokeLinejoin="round" />
        <rect x="-8" y="-4" width="16" height="20" rx="3" fill="#6b3e1f" stroke="#22140d" strokeWidth="2.8" />
        <circle cx="-16" cy="-6" r="5" fill="#fff3b0" stroke="#22140d" strokeWidth="2" />
      </svg>

      <svg
        viewBox="-55 -66 110 116"
        className="absolute w-[56px] -translate-x-1/2 -translate-y-1/2 sm:w-[74px]"
        style={{ left: `${(265 / WORLD_WIDTH) * 100}%`, top: `${(290 / WORLD_HEIGHT) * 100}%` }}
      >
        <path d="M-18 42 L-10 -22 L10 -22 L18 42 Z" fill="#e6cfa0" stroke="#22140d" strokeWidth="3" />
        <path d="M-14 -22 L0 -38 L14 -22 Z" fill="#b83b2a" stroke="#22140d" strokeWidth="3" />
        <g transform="translate(0, -14) rotate(24)">
          <rect x="-4" y="-44" width="8" height="88" rx="2" fill="#f7eed7" stroke="#22140d" strokeWidth="2.4" />
          <rect x="-44" y="-4" width="88" height="8" rx="2" fill="#f7eed7" stroke="#22140d" strokeWidth="2.4" />
        </g>
        <circle cx="0" cy="-14" r="6" fill="#e3a634" stroke="#22140d" strokeWidth="2.4" />
      </svg>

      <svg
        viewBox="-42 -76 84 134"
        className="absolute w-[48px] -translate-x-1/2 -translate-y-1/2 sm:w-[62px]"
        style={{ left: `${(1855 / WORLD_WIDTH) * 100}%`, top: `${(275 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="46" rx="34" ry="9" fill="rgba(18,16,12,0.3)" />
        <rect x="-20" y="-26" width="40" height="72" rx="4" fill="#cfc7b4" stroke="#211611" strokeWidth="3.2" />
        <path d="M-26 -24 L-26 -38 L-14 -38 L-14 -28 L-6 -28 L-6 -38 L6 -38 L6 -28 L14 -28 L14 -38 L26 -38 L26 -24 Z" fill="#b5ab98" stroke="#211611" strokeWidth="3" />
        <rect x="-6" y="-4" width="12" height="18" rx="6" fill="#3a2c24" />
        <path d="M0 -38 L0 -68 L22 -58 L0 -48" fill="#3078c9" stroke="#1b120e" strokeWidth="2.4" />
      </svg>

      <svg
        viewBox="-92 -106 184 198"
        className="absolute w-[108px] -translate-x-1/2 -translate-y-1/2 sm:w-[144px]"
        style={{ left: `${(3465 / WORLD_WIDTH) * 100}%`, top: `${(290 / WORLD_HEIGHT) * 100}%` }}
      >
        <ellipse cx="0" cy="70" rx="86" ry="18" fill="rgba(12,8,14,0.48)" />
        <rect x="-56" y="-44" width="32" height="114" fill="#3d3448" stroke="#191019" strokeWidth="3.8" />
        <rect x="24" y="-44" width="32" height="114" fill="#3d3448" stroke="#191019" strokeWidth="3.8" />
        <rect x="-28" y="-20" width="56" height="90" fill="#51445e" stroke="#191019" strokeWidth="3.8" />
        <path d="M-64 -42 L-40 -96 L-16 -42 Z" fill="#8e2330" stroke="#191019" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M16 -42 L40 -96 L64 -42 Z" fill="#8e2330" stroke="#191019" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-22 -20 L0 -80 L22 -20 Z" fill="#a82a38" stroke="#191019" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-14 70 L-14 34 A14 14 0 0 1 14 34 L14 70 Z" fill="#ff9e3d" stroke="#191019" strokeWidth="3.2" />
        <circle cx="-40" cy="-16" r="5" fill="#ffd159" />
        <circle cx="40" cy="-16" r="5" fill="#ffd159" />
      </svg>

      {trees.map(([x, y, s, variant], idx) => (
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
          <TreeCluster x={0} y={0} scale={1} variant={variant} />
        </svg>
      ))}
    </div>
  );
}

/**
 * Flagship Kingdom Rush-Style 50-Stage Winding Campaign Map.
 * - 100% pure-code smooth cel-shaded SVG world spanning 3 biomes.
 * - Smooth golden progress path, pulsing current-stage beacon flag, boss crowns, 3-star rings & lock badges.
 * - Fits cleanly inside 100dvh with mobile safe-area insets.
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
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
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
  const isCurrentLocked = currentStage.stage > safeHighest;
  const totalStars = useMemo(
    () => CHAPTER_1_STAGES.reduce((sum, s) => sum + (savedStars[s.stage] ?? 0), 0),
    [savedStars],
  );

  const scrollToStage = useCallback((stageNum: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    const node = getStageByNumber(stageNum);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetX = (node.x / WORLD_WIDTH) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, Math.min(maxScroll, targetX)), behavior });

    const pill = stripRef.current?.querySelector(`[data-jump-stage="${stageNum}"]`) as HTMLElement | null;
    pill?.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
  }, []);

  useEffect(() => {
    scrollToStage(selectedStage, 'auto');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
    dragState.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = dragState.current.scrollLeft - (e.clientX - dragState.current.startX);
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handlePickStage = (node: StageNode) => {
    playHudClickSound(true, 'soft');
    onSelectStage(node.stage);
    scrollToStage(node.stage, 'smooth');
  };

  const handleJumpZone = (zoneId: ChapterZoneId) => {
    const z = CHAPTER_ZONES.find((item) => item.id === zoneId);
    if (!z) return;
    playHudClickSound(true, 'soft');
    const midStage = Math.round((z.startStage + z.endStage) / 2);
    scrollToStage(midStage, 'smooth');
  };

  const diffBadgeColor =
    currentStage.difficulty === 'Trùm'
      ? '#ff6b6b'
      : currentStage.difficulty === 'Khó' || currentStage.difficulty === 'Tinh anh'
        ? '#ffa24d'
        : currentStage.difficulty === 'Vừa'
          ? '#ffe066'
          : '#7cf08f';

  return (
    <main
      className="screen-lock bg-[#2c4430] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Main Panoramic Scrollable 50-Stage Kingdom Rush World */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Forged-Walnut & Hammered-Brass Top Header */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-2.5 py-2 sm:px-4"
          style={{
            background: 'linear-gradient(180deg, rgba(22, 14, 10, 0.72) 0%, rgba(22, 14, 10, 0) 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'soft');
              onBackToLobby();
            }}
            className="btn-royal-parchment pointer-events-auto inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-extrabold sm:h-[38px] sm:px-4 sm:text-sm"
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

          {/* Zone Quick-Jump Pills */}
          <div className="pointer-events-auto flex min-w-0 items-center gap-1 overflow-x-auto rounded-full border-2 border-[#1f130d] bg-[#2c1e17]/90 p-0.5 shadow-lg">
            {CHAPTER_ZONES.map((z) => {
              const isActive = activeZoneId === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => handleJumpZone(z.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-extrabold transition-colors sm:px-3.5 sm:py-1.5 sm:text-xs ${
                    isActive
                      ? 'bg-gradient-to-b from-[#ffe27a] to-[#e09d24] text-[#261408] shadow-[inset_0_1.5px_0_#fff7c4]'
                      : 'text-[#e8d9bd] hover:bg-white/10'
                  }`}
                >
                  {z.id === 'highland' ? (
                    <span className="sm:hidden">Cao Nguyên</span>
                  ) : z.id === 'valley' ? (
                    <span className="sm:hidden">Thung Lũng</span>
                  ) : (
                    <span className="sm:hidden">Đồng Xanh</span>
                  )}
                  <span className="hidden sm:inline">
                    {z.name} ({z.startStage}–{z.endStage})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto flex h-[34px] shrink-0 items-center gap-1.5 rounded-full border-2 border-[#1e120c] bg-[#2b1d16]/95 px-2.5 text-xs font-extrabold text-[#ffe999] shadow-lg sm:h-[38px] sm:px-3.5 sm:text-sm">
            <MapStar filled className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </div>
        </header>

        {/* Smooth Scroll Arrows */}
        <button
          type="button"
          aria-label="Cuộn bản đồ sang trái"
          onClick={() => scrollRef.current?.scrollBy({ left: -520, behavior: 'smooth' })}
          className="btn-royal-iron absolute top-1/2 left-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full sm:h-11 sm:w-11"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="#fff2cf" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Cuộn bản đồ sang phải"
          onClick={() => scrollRef.current?.scrollBy({ left: 520, behavior: 'smooth' })}
          className="btn-royal-iron absolute top-1/2 right-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full sm:h-11 sm:w-11"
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
            {/* Pure-code smooth fantasy world backdrop + non-distorted SVG landmarks */}
            <WorldMapArtwork />
            <WorldMapLandmarks />

            {/* Region Banner Plaques */}
            {CHAPTER_ZONES.map((zone) => {
              const centerPct = (((zone.xStart + zone.xEnd) / 2) / WORLD_WIDTH) * 100;
              return (
                <div
                  key={zone.id}
                  aria-hidden="true"
                  style={{ left: `${centerPct}%`, top: '14%' }}
                  className="kr-zone-plaque pointer-events-none absolute z-10 -translate-x-1/2"
                >
                  <div className="rounded-full border-2 border-[#23140e] bg-gradient-to-b from-[#4f3627]/95 to-[#2b1b13]/95 px-4 py-1 text-[11px] font-extrabold tracking-wide text-[#ffe89f] shadow-[0_3px_0_#1a0f0a] sm:px-5 sm:py-1.5 sm:text-xs">
                    {zone.name.toUpperCase()} · MÀN {zone.startStage}–{zone.endStage}
                  </div>
                </div>
              );
            })}

            {/* Smooth Winding Adventure Path (base road + unlocked glowing golden path) */}
            <svg
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {/* Soft ground shadow */}
              <path
                d={trailPath}
                fill="none"
                stroke="#182218"
                strokeWidth="30"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.28"
                transform="translate(0, 7)"
              />
              {/* Dark ink rim */}
              <path
                d={trailPath}
                fill="none"
                stroke="#2c1b12"
                strokeWidth="26"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Warm sandstone dirt road */}
              <path
                d={trailPath}
                fill="none"
                stroke="#e6cf9e"
                strokeWidth="17"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Cream dotted stepping trail */}
              <path
                d={trailPath}
                fill="none"
                stroke="#fff8e0"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="10 18"
                opacity="0.88"
              />
              {/* Unlocked/completed radiant golden path */}
              {safeHighest > 1 ? (
                <path
                  d={unlockedPath}
                  fill="none"
                  stroke="#ffd452"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="14 14"
                  opacity="0.92"
                />
              ) : null}
            </svg>

            {/* Kingdom Rush Round Beveled Stage Medallions (1 -> 50) */}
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
                  className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform duration-150 hover:z-30 hover:scale-110 ${
                    isSelected ? 'z-30 scale-115' : isCurrentFrontier ? 'z-20' : 'z-10'
                  }`}
                >
                  {/* Waving Current-Frontier Beacon Banner */}
                  {isCurrentFrontier && !node.isBoss ? (
                    <div className="kr-map-flag pointer-events-none mb-0.5 flex items-center gap-0.5 rounded-full border border-[#1d110c] bg-gradient-to-b from-[#72eb60] to-[#2c8c2e] px-1.5 py-[1px] text-[9px] font-black text-white shadow">
                      <span>TIẾP</span>
                    </div>
                  ) : null}

                  {/* Boss Crown Emblem */}
                  {node.isBoss ? <MapBossCrest isFinal={node.stage === TOTAL_STAGES} /> : null}

                  {/* Pulsing Golden Beacon Ring for frontier or selected node */}
                  <div className="relative flex items-center justify-center">
                    {(isCurrentFrontier || isSelected) && !isLocked ? (
                      <span
                        aria-hidden="true"
                        className={`kr-map-pulse pointer-events-none absolute -inset-2 rounded-full border-[3px] ${
                          isSelected ? 'border-[#fff2a8]' : 'border-[#72ff7a]'
                        }`}
                      />
                    ) : null}

                    {/* Round Beveled Shield Node */}
                    <div
                      className={`relative flex items-center justify-center rounded-full border-[3px] font-black tabular-nums transition-shadow ${
                        node.isBoss
                          ? 'h-11 w-11 text-sm sm:h-12 sm:w-12 sm:text-base'
                          : isCurrentFrontier
                            ? 'h-10 w-10 text-sm sm:h-11 sm:w-11 sm:text-base'
                            : 'h-9 w-9 text-xs sm:h-10 sm:w-10 sm:text-sm'
                      } ${
                        isSelected
                          ? 'border-[#fff7cf] text-[#281408]'
                          : isLocked
                            ? 'border-[#1d1614] text-[#d5cbbd]'
                            : node.isBoss
                              ? 'border-[#251010] text-[#fff6e0]'
                              : isCompleted
                                ? 'border-[#10203a] text-[#fffdf5]'
                                : 'border-[#142c13] text-[#fffdf5]'
                      }`}
                      style={{
                        background: isSelected
                          ? 'linear-gradient(180deg, #ffea82 0%, #f0ad22 58%, #b8700d 100%)'
                          : isLocked
                            ? 'linear-gradient(180deg, #6d645d 0%, #443d38 100%)'
                            : node.isBoss
                              ? 'linear-gradient(180deg, #f25f58 0%, #bd2826 58%, #7a1316 100%)'
                              : isCompleted
                                ? 'linear-gradient(180deg, #6cb4ff 0%, #2f75d1 58%, #1a478c 100%)'
                                : 'linear-gradient(180deg, #74e364 0%, #379c35 58%, #1f6620 100%)',
                        boxShadow: isSelected
                          ? 'inset 0 2.5px 0 #fffbd6, 0 0 18px rgba(255,222,102,0.85), 0 4px 0 #1f110a'
                          : 'inset 0 2px 0 rgba(255,255,255,0.42), 0 4px 0 #1b110c, 0 6px 12px rgba(0,0,0,0.34)',
                      }}
                    >
                      {isLocked ? (
                        <MapLock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      ) : node.isBoss ? (
                        <span className="flex flex-col items-center leading-none">
                          <MapSkullMini className="h-2.5 w-2.5 -mb-0.5 opacity-90" />
                          <span>{node.stage}</span>
                        </span>
                      ) : (
                        <span>{node.stage}</span>
                      )}
                    </div>
                  </div>

                  {/* Crisp 3-Star Row */}
                  <div className="mt-0.5 flex items-center gap-[1px] rounded-full bg-[#1a110d]/70 px-1 py-[1px]">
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

      {/* Forged-Walnut & Brass Bottom Stage Action Dock */}
      <footer
        className="relative z-30 flex shrink-0 items-center justify-between gap-2 border-t-[3px] border-[#1e120c] px-2.5 py-2 sm:gap-3 sm:px-4 sm:py-2.5"
        style={{
          background: 'linear-gradient(180deg, #4b3426 0%, #2a1c14 100%)',
          boxShadow: 'inset 0 2px 0 rgba(255,224,160,0.22)',
        }}
      >
        {/* Left: Selected Stage Info Card */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden flex-col leading-tight sm:flex">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black text-[#ffe68a]">
                Màn {currentStage.stage}
                {currentStage.isBoss ? ' · TRÙM' : ''}
              </span>
              <span
                className="rounded-full border border-[#1d110b] bg-[#21150f] px-2 py-[1px] text-[10px] font-extrabold"
                style={{ color: diffBadgeColor }}
              >
                {currentStage.difficulty}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#e6d6bc]">
              {currentStage.biomeLabel} · {currentStage.waveCount} đợt quái
            </span>
          </div>

          <button
            type="button"
            disabled={isCurrentLocked}
            onClick={() => {
              if (isCurrentLocked) return;
              playHudClickSound(true, 'shield');
              onOpenStagePreview(currentStage.stage);
            }}
            className="btn-royal-emerald inline-flex h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-black disabled:cursor-not-allowed disabled:opacity-55 sm:h-[42px] sm:px-5 sm:text-sm"
          >
            {isCurrentLocked ? (
              <>
                <MapLock className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">Thắng Màn {currentStage.stage - 1}</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true">
                  <path d="M7 5l12 7-12 7V5z" fill="#fffdf5" stroke="#143a13" strokeWidth="2" strokeLinejoin="round" />
                </svg>
                <span className="whitespace-nowrap">CHIẾN ĐẤU · MÀN {currentStage.stage}</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Quick 1..50 Stage Ribbon */}
        <div
          ref={stripRef}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5"
          style={{ scrollbarWidth: 'none' }}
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
                    ? 'border-[#fff7cf] bg-gradient-to-b from-[#ffe678] to-[#de961b] text-[#281508]'
                    : locked
                      ? 'border-[#1d1410] bg-[#3b332e] text-[#9b8f82]'
                      : node.isBoss
                        ? 'border-[#250e0e] bg-gradient-to-b from-[#df524c] to-[#9b1e20] text-[#fff6e2]'
                        : hasStars
                          ? 'border-[#10213a] bg-gradient-to-b from-[#559df0] to-[#2459a8] text-[#fffdf5]'
                          : 'border-[#1f130e] bg-[#5c4334] text-[#f5e7cb]'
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
