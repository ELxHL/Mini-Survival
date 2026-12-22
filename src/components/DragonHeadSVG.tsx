import type { CharacterPalette, DragonPose } from '../character/types';

export interface DragonHeadProps {
  variant: 'top' | 'left' | 'right';
  palette: CharacterPalette;
  pose: DragonPose;
  inkWeight: number;
  rimPass?: boolean;
  rimColor?: string;
  rimExtra?: number;
}

/**
 * Hand-sculpted Eastern sumi-e wolf-dragon head & curved mane-fringed neck.
 * Designed around organic curling cloud-fur tufts, thick tapered ink outlines,
 * a luminous creamy-white skull, razor-sharp crimson eyebrow crests, snarling
 * fangs, and an articulated jaw.
 */
export function DragonHeadSVG({
  variant,
  palette,
  pose,
  inkWeight,
  rimPass = false,
  rimColor = '#ffffff',
  rimExtra = 7,
}: DragonHeadProps) {
  const strokeMain = inkWeight;
  const strokeThin = Math.max(1.2, inkWeight * 0.48);

  const placement =
    variant === 'top'
      ? {
          baseX: 28,
          baseY: -102,
          baseRot: 12,
          baseScale: 0.9,
          neckPath:
            'M -96 76 C -104 28, -80 -16, -34 -22 C -6 -26, 12 -18, 22 -8 L 12 34 C -10 24, -34 22, -52 38 C -64 48, -68 68, -60 88 Z',
          neckShadowPath:
            'M -78 80 C -84 38, -66 4, -28 -6 C -12 -10, 4 -6, 14 2 L 8 22 C -14 14, -36 16, -54 32 C -66 44, -70 64, -64 82 Z',
          bellyCurve: 'M -62 82 C -66 56, -58 38, -42 28 C -26 18, -6 18, 12 28',
        }
      : variant === 'left'
        ? {
            baseX: -96,
            baseY: 2,
            baseRot: 146,
            baseScale: 0.84,
            neckPath:
              'M -90 58 C -88 14, -64 -18, -26 -20 C -2 -22, 12 -14, 22 -6 L 12 34 C -10 24, -30 22, -48 36 C -60 46, -64 62, -58 76 Z',
            neckShadowPath:
              'M -74 62 C -72 24, -52 -4, -22 -6 C -4 -8, 8 0, 16 8 L 8 22 C -14 14, -32 16, -48 30 C -60 40, -64 54, -60 68 Z',
            bellyCurve: 'M -60 68 C -62 48, -54 34, -40 26 C -26 18, -6 18, 12 26',
          }
        : {
            baseX: 108,
            baseY: 8,
            baseRot: 5,
            baseScale: 0.88,
            neckPath:
              'M -96 44 C -84 0, -58 -20, -24 -20 C 0 -20, 14 -12, 22 -4 L 12 34 C -10 24, -32 24, -52 38 C -66 48, -74 62, -78 76 Z',
            neckShadowPath:
              'M -82 48 C -72 10, -50 -6, -20 -6 C -2 -6, 10 2, 18 10 L 8 24 C -14 16, -34 16, -54 32 C -66 42, -74 54, -76 68 Z',
            bellyCurve: 'M -76 68 C -70 48, -58 34, -42 26 C -26 18, -6 18, 12 28',
          };

  const flipY = variant === 'left' ? -1 : 1;
  const w = pose.maneWave * 0.35;
  const jawRot = pose.jawAngle;

  const transform = `translate(${placement.baseX + pose.tx} ${placement.baseY + pose.ty}) rotate(${
    placement.baseRot + pose.rot
  }) scale(${placement.baseScale * pose.scale} ${placement.baseScale * pose.scale * flipY})`;

  // Curling cloud-like Eastern dragon mane silhouette (soft swooping curls, never straight fins!)
  const dorsalCurl1 = `M -90 22 C -108 ${8 + w}, -114 ${-10 + w}, -100 ${-20 + w} C -100 ${-6 + w}, -88 ${2}, -76 2 Z`;
  const dorsalCurl2 = `M -68 -8 C -82 ${-26 + w * 0.7}, -80 ${-46 + w * 0.6}, -62 ${-54 + w * 0.5} C -66 ${-38 + w * 0.4}, -56 ${-26}, -44 -18 Z`;
  const dorsalCurl3 = `M -36 -18 C -48 ${-38 - w * 0.4}, -42 ${-58 - w * 0.3}, -24 ${-62 - w * 0.2} C -32 ${-44 - w * 0.2}, -24 -32, -14 -20 Z`;
  const earSweep = `M -16 -18 C -26 ${-38 + w * 0.4}, -26 ${-56 + w * 0.4}, -12 ${-66 + w * 0.3} C -10 ${-48}, -2 ${-34}, 6 -22 Z`;

  // Bold snarling wolf-dragon upper skull with organic flared snout & cheek ruff
  const skullPath =
    'M -30 -2 C -26 -24, -8 -36, 16 -34 C 30 -32, 42 -20, 56 -14 C 68 -10, 78 -12, 84 -6 C 88 0, 84 8, 76 11 C 62 15, 42 12, 26 14 C 14 16, 2 22, -12 20 C -26 26, -38 22, -48 16 C -36 10, -32 4, -30 -2 Z';
  // Fluffy curling cheek mane sweeping backward like ukiyo-e waves
  const cheekRuff =
    'M -18 4 C -32 0, -48 -4, -56 6 C -46 8, -42 12, -38 14 C -50 18, -58 26, -46 34 C -36 28, -28 24, -18 26 C -26 34, -24 42, -10 38 C -6 30, -2 24, 4 20 Z';
  const jawPath =
    'M -6 2 C 14 4, 38 6, 58 6 C 62 12, 58 20, 46 21 C 28 22, 10 18, -4 14 C -14 22, -26 26, -36 20 C -24 12, -16 6, -6 2 Z';
  const beardCurl =
    'M 4 16 C -2 24, -8 28, -14 26 C -4 30, 8 28, 16 20 Z M 22 18 C 18 28, 12 32, 4 30 C 16 34, 28 30, 34 20 Z';
  const browHorn =
    'M 2 -28 C -10 -44, -22 -52, -38 -54 C -26 -42, -18 -34, -10 -22 Z';

  if (rimPass) {
    const sw = strokeMain + rimExtra;
    return (
      <g
        transform={transform}
        fill={rimColor}
        stroke={rimColor}
        strokeWidth={sw}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d={dorsalCurl1} />
        <path d={dorsalCurl2} />
        <path d={dorsalCurl3} />
        <path d={earSweep} />
        <path d={placement.neckPath} />
        <g transform={`translate(6 12) rotate(${jawRot})`}>
          <path d={jawPath} />
          <path d={beardCurl} />
        </g>
        <path d={cheekRuff} />
        <path d={skullPath} />
        <path d={browHorn} />
      </g>
    );
  }

  return (
    <g transform={transform}>
      {/* 1. Soft curling sumi-e mane tufts along the spine */}
      <g>
        <path
          d={dorsalCurl1}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain * 0.85}
          strokeLinejoin="round"
        />
        <path
          d={`M -88 18 C -100 ${6 + w}, -100 ${-4 + w}, -92 ${-10 + w} C -90 ${0}, -82 6, -74 6 Z`}
          fill={palette.dragonManeDark}
        />
        <path
          d={dorsalCurl2}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain * 0.85}
          strokeLinejoin="round"
        />
        <path
          d={`M -66 -12 C -74 ${-26 + w * 0.5}, -72 ${-36 + w * 0.5}, -62 ${-42 + w * 0.4} C -62 ${-30}, -54 -22, -46 -18 Z`}
          fill={palette.dragonManeDark}
        />
        <path
          d={dorsalCurl3}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain * 0.85}
          strokeLinejoin="round"
        />
        <path
          d={`M -34 -20 C -40 ${-36 - w * 0.3}, -36 ${-46 - w * 0.2}, -26 ${-50 - w * 0.2} C -28 ${-36}, -22 -28, -16 -20 Z`}
          fill={palette.dragonManeDark}
        />
        {/* Swept ear flame crest */}
        <path
          d={earSweep}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain * 0.9}
          strokeLinejoin="round"
        />
        <path
          d={`M -12 -24 C -18 ${-38 + w * 0.3}, -18 ${-48 + w * 0.3}, -12 ${-54 + w * 0.2} C -10 -42, -4 -32, 0 -24 Z`}
          fill={palette.dragonManeDark}
        />
      </g>

      {/* 2. Curved creamy-white scaled serpentine neck */}
      <path
        d={placement.neckPath}
        fill={palette.dragonBody}
        stroke={palette.ink}
        strokeWidth={strokeMain}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d={placement.neckShadowPath} fill={palette.dragonShadow} opacity="0.52" />

      {/* Organic black ink flame-swirl markings tucked INSIDE the neck */}
      <path
        d="M -78 24 C -70 10, -56 2, -48 8 C -58 14, -64 24, -62 36 C -70 30, -76 28, -78 24 Z"
        fill={palette.dragonManeDark}
      />
      <path
        d="M -46 -4 C -36 -14, -22 -16, -16 -8 C -26 -6, -34 0, -36 10 C -44 6, -48 2, -46 -4 Z"
        fill={palette.dragonManeDark}
      />
      {/* Subtle gold ember flecks on the ink markings */}
      <circle cx="-62" cy="14" r="2.8" fill={palette.goldBright} />
      <circle cx="-30" cy="-6" r="2.6" fill={palette.goldBright} />
      <circle cx="-54" cy="24" r="1.9" fill={palette.gold} />

      {/* Segmented belly scale ink line */}
      <path
        d={placement.bellyCurve}
        fill="none"
        stroke={palette.ink}
        strokeWidth={strokeThin}
        strokeLinecap="round"
      />
      <path
        d="M -52 36 L -42 46 M -36 26 L -28 36 M -20 22 L -12 31"
        fill="none"
        stroke={palette.ink}
        strokeWidth={strokeThin * 0.85}
        strokeLinecap="round"
      />

      {/* 3. Open deep crimson throat cavity */}
      <path
        d="M 4 2 L 54 10 L 38 34 L 4 22 Z"
        fill={palette.dragonMouth}
        stroke={palette.ink}
        strokeWidth={strokeThin}
        strokeLinejoin="round"
      />

      {/* 4. Articulated Lower Jaw + Teeth + Curled Crimson Tongue */}
      <g transform={`translate(6 12) rotate(${jawRot})`}>
        <path
          d="M 4 6 C 20 4, 34 0, 48 6 C 38 10, 26 12, 16 10 C 24 14, 32 16, 40 16 C 24 19, 10 15, 2 11 Z"
          fill={palette.dragonCrest}
          stroke={palette.ink}
          strokeWidth={strokeThin * 0.75}
          strokeLinejoin="round"
        />
        {/* Lower sharp ivory fangs */}
        <path
          d="M 18 7 L 22 -3 L 26 8 Z M 34 8 L 38 -4 L 43 8 Z M 48 7 L 52 -2 L 56 7 Z"
          fill={palette.rim}
          stroke={palette.ink}
          strokeWidth={strokeThin * 0.8}
          strokeLinejoin="round"
        />
        <path
          d={jawPath}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain}
          strokeLinejoin="round"
        />
        <path
          d="M 2 12 C 20 14, 40 14, 54 11 C 52 17, 44 20, 36 20 C 20 20, 8 17, 2 12 Z"
          fill={palette.dragonShadow}
          opacity="0.68"
        />
        <path
          d={beardCurl}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeThin}
          strokeLinejoin="round"
        />
      </g>

      {/* 5. Cheek Ruff + Sculpted Creamy-White Skull */}
      <g>
        <path
          d={cheekRuff}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain * 0.9}
          strokeLinejoin="round"
        />
        <path
          d="M -22 10 C -34 10, -40 16, -34 22 C -26 20, -20 16, -14 14 Z"
          fill={palette.dragonManeDark}
        />

        {/* Upper sharp fangs */}
        <path
          d="M 26 10 L 31 22 L 36 10 Z M 46 11 L 51 24 L 56 10 Z M 64 9 L 69 20 L 74 8 Z"
          fill={palette.rim}
          stroke={palette.ink}
          strokeWidth={strokeThin * 0.82}
          strokeLinejoin="round"
        />

        <path
          d={skullPath}
          fill={palette.dragonBody}
          stroke={palette.ink}
          strokeWidth={strokeMain}
          strokeLinejoin="round"
        />
        {/* Clean cel-shaded underside shadow across the jaw/cheek */}
        <path
          d="M -12 10 C 16 4, 44 2, 78 2 C 78 8, 72 11, 64 12 C 42 13, 20 12, 0 16 C -10 18, -20 16, -26 12 Z"
          fill={palette.dragonShadow}
          opacity="0.48"
        />

        {/* Signature RAZOR-THIN sweeping crimson eyebrow crest (keeps face crisp white!) */}
        <path
          d="M -14 -16 C 2 -24, 18 -26, 36 -18 C 44 -14, 54 -10, 66 -8 C 52 -6, 40 -8, 28 -12 C 14 -18, 0 -16, -18 -10 Z"
          fill={palette.dragonCrest}
          stroke={palette.ink}
          strokeWidth={strokeThin * 0.5}
          strokeLinejoin="round"
        />
        {/* Delicate secondary crimson flick at forehead */}
        <path
          d="M -4 -24 C 8 -28, 20 -28, 30 -24 C 18 -24, 8 -22, -4 -20 Z"
          fill={palette.dragonCrest}
        />

        {/* Sleek short dark horn rising off brow */}
        <path
          d={browHorn}
          fill={palette.hornBase}
          stroke={palette.ink}
          strokeWidth={strokeThin}
          strokeLinejoin="round"
        />
        <path
          d="M -20 -40 C -26 -46, -32 -50, -38 -54 C -30 -46, -22 -40, -16 -34 Z"
          fill={palette.dragonCrest}
        />

        {/* Fierce narrow eye tucked beneath thick arched ink brow */}
        <path d="M 16 -9 C 24 -13, 33 -11, 38 -6 C 30 -2, 22 -3, 16 -9 Z" fill={palette.ink} />
        <path d="M 20 -8 C 25 -10, 30 -9, 34 -6 C 29 -4, 24 -5, 20 -8 Z" fill={palette.dragonEye} />
        <circle cx="28" cy="-7.2" r="1.4" fill={palette.rim} />

        {/* Nostril curl & subtle snout wrinkle */}
        <path d="M 70 -4 C 74 -6, 77 -4, 77 -1 C 74 1, 71 0, 70 -4 Z" fill={palette.ink} />
        <path
          d="M 42 -4 C 48 -6, 56 -5, 62 -2"
          fill="none"
          stroke={palette.ink}
          strokeWidth={strokeThin * 0.85}
          strokeLinecap="round"
        />

        {/* Golden accent whisker curving lightly downward */}
        <path
          d={`M 62 4 C 74 ${10 + w * 0.4}, 84 ${18 + w * 0.5}, 92 ${12 + w * 0.4}`}
          fill="none"
          stroke={palette.goldBright}
          strokeWidth={strokeThin * 1.1}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
