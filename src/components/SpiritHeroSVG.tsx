import type { CharacterFramePose, CharacterPalette, LayerKey, StudioConfig } from '../character/types';
import { getExplodedOffset, isLayerVisible } from '../character/kinematics';
import { DragonHeadSVG } from './DragonHeadSVG';

export interface SpiritHeroProps {
  config: StudioConfig;
  palette: CharacterPalette;
  pose: CharacterFramePose;
  idPrefix?: string;
  includeStageTile?: boolean;
}

/**
 * Full layered procedural vector composition of the Ink-Spirit Dragon Chibi Hero.
 * Features refined serene chibi proportions, lush flared gold-trimmed haori,
 * delicate crescent oni horns, dark ink vortex core, translucent wind rings,
 * red sun disc cleanly tucked into open upper-left space, and zero-cost vector rim halo.
 */
export function SpiritHeroSVG({
  config,
  palette,
  pose,
  idPrefix = 'hero',
  includeStageTile = true,
}: SpiritHeroProps) {
  const showShadow = isLayerVisible('shadow', config.layers, config.buildStep);
  const showAura = isLayerVisible('aura', config.layers, config.buildStep);
  const showDragons = isLayerVisible('dragons', config.layers, config.buildStep);
  const showBody = isLayerVisible('body', config.layers, config.buildStep);
  const showHair = isLayerVisible('hairHorns', config.layers, config.buildStep);
  const showRim = isLayerVisible('rim', config.layers, config.buildStep) && config.rimWidth > 0.2;
  const showHighlights = isLayerVisible('highlights', config.layers, config.buildStep);

  const ink = config.inkWeight;
  const inkThin = Math.max(1.1, ink * 0.5);
  const rimExtra = config.rimWidth * 2.05;

  const offset = (key: LayerKey) => getExplodedOffset(key, config.exploded);

  const shOff = offset('shadow');
  const auOff = offset('aura');
  const drOff = offset('dragons');
  const bdOff = offset('body');
  const hhOff = offset('hairHorns');
  const hlOff = offset('highlights');

  const hornGradId = `${idPrefix}-horn-grad`;
  const orbGradId = `${idPrefix}-orb-grad`;
  const lanternGradId = `${idPrefix}-lantern-grad`;

  // Place the iconic crimson sun disc cleanly in the upper-left negative space!
  const orbRad = ((pose.orbAngle * 0.35 - 134) * Math.PI) / 180;
  const orbX = Math.cos(orbRad) * 116;
  const orbY = Math.sin(orbRad) * 108 - 10;

  const wisp1Rad = pose.wispPhase;
  const wisp2Rad = pose.wispPhase + 2.25;
  const wisp3Rad = pose.wispPhase + 4.35;

  const heroTransform = `translate(0 ${pose.heroY + 8}) rotate(${pose.heroTilt}) scale(${pose.heroScaleX} ${pose.heroScaleY})`;

  // Refined chibi silhouette paths shared with the pure-vector white sticker rim pass
  const tailPath =
    'M -4 -8 C -4 14, -14 32, -26 48 C -34 58, -42 66, -46 70 C -30 66, -16 54, -4 34 C 6 18, 10 4, 10 -8 Z';
  const rightLegPath = 'M -6 -2 L 10 -2 C 14 12, 12 24, 4 32 C -4 34, -8 28, -6 18 Z';
  const skirtPath = `M -20 26 L 20 26 L ${28 + pose.coatSway * 0.35} 62 L 8 52 L -4 62 L ${-24 - pose.coatSway * 0.35} 58 Z`;
  const leftWingPath = `M -16 4 C -38 14, ${-50 - pose.coatSway * 0.4} 38, ${-48 - pose.coatSway * 0.65} 62 C -30 60, -18 48, -14 32 Z`;
  const rightWingPath = `M 16 4 C 36 14, ${48 + pose.coatSway * 0.35} 36, ${46 + pose.coatSway * 0.55} 60 C 28 58, 16 46, 12 30 Z`;
  const furCollarPath =
    'M -28 -2 C -34 6, -30 16, -20 18 C -16 22, -8 20, -4 14 C 0 18, 6 18, 10 14 C 16 20, 24 22, 28 16 C 34 10, 32 2, 24 -4 C 16 -10, -18 -10, -28 -2 Z';
  const backHairPath = `M -28 -24 C -44 -14, ${-50 - pose.hairSway * 0.5} 0, ${-50 - pose.hairSway * 0.6} 14 L -32 4 L -32 16 L -18 2 L 18 2 L 32 16 L 32 4 L ${48 + pose.hairSway * 0.55} 12 C ${48 + pose.hairSway * 0.45} -2, 42 -14, 28 -24 Z`;
  const leftHornPath = 'M -13 -42 C -18 -56, -26 -66, -22 -78 C -16 -66, -8 -56, -5 -42 Z';
  const rightHornPath = 'M 11 -42 C 18 -56, 26 -66, 22 -78 C 14 -66, 8 -56, 4 -42 Z';
  const leftHairPath = `M 1 -48 C -16 -50, -30 -38, -34 -22 C -40 -14, ${-46 - pose.hairSway * 0.3} -4, ${-44 - pose.hairSway * 0.4} 6 C -36 -2, -28 -8, -22 -14 C -24 -2, -22 8, -16 14 C -15 2, -13 -10, -8 -20 C -4 -14, 0 -10, 3 -18 C 5 -28, 5 -38, 1 -48 Z`;
  const rightHairPath = `M -1 -48 C 16 -50, 30 -38, 34 -22 C 40 -14, ${46 + pose.hairSway * 0.3} -4, ${44 + pose.hairSway * 0.4} 6 C 36 -2, 28 -8, 22 -14 C 24 -2, 22 8, 16 14 C 15 2, 13 -10, 8 -20 C 4 -14, 0 -10, -1 -18 Z`;

  const renderRimLayer = (rimColor: string, extraWidth: number, opacity = 1) => (
    <g opacity={opacity}>
      {showDragons && config.dragonCount > 0 && (
        <g transform={`translate(${drOff.x} ${drOff.y})`}>
          {config.dragonCount >= 1 && (
            <DragonHeadSVG
              variant="top"
              palette={palette}
              pose={pose.dragons.top}
              inkWeight={ink}
              rimPass
              rimColor={rimColor}
              rimExtra={extraWidth}
            />
          )}
          {config.dragonCount >= 2 && (
            <DragonHeadSVG
              variant="left"
              palette={palette}
              pose={pose.dragons.left}
              inkWeight={ink}
              rimPass
              rimColor={rimColor}
              rimExtra={extraWidth}
            />
          )}
          {config.dragonCount >= 3 && (
            <DragonHeadSVG
              variant="right"
              palette={palette}
              pose={pose.dragons.right}
              inkWeight={ink}
              rimPass
              rimColor={rimColor}
              rimExtra={extraWidth}
            />
          )}
        </g>
      )}
      {showBody && (
        <g
          transform={`translate(${bdOff.x} ${bdOff.y}) ${heroTransform}`}
          fill={rimColor}
          stroke={rimColor}
          strokeWidth={ink + extraWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <g transform={`translate(-8 50) rotate(${pose.tailSway * 0.55})`}>
            <path d={tailPath} />
          </g>
          <g transform={`translate(10 44) rotate(${-pose.tailSway * 0.3})`}>
            <path d={rightLegPath} />
          </g>
          <path d={skirtPath} />
          <path d={leftWingPath} />
          <path d={rightWingPath} />
          <path d={furCollarPath} />
          <g transform={`translate(34 10) rotate(${pose.lanternSwing})`}>
            <circle cx="0" cy="18" r="11.5" />
          </g>
        </g>
      )}
      {showHair && (
        <g
          transform={`translate(${hhOff.x} ${hhOff.y}) ${heroTransform}`}
          fill={rimColor}
          stroke={rimColor}
          strokeWidth={ink + extraWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d={backHairPath} />
          <path d={leftHornPath} />
          <path d={rightHornPath} />
          <path d={leftHairPath} />
          <path d={rightHairPath} />
        </g>
      )}
    </g>
  );

  return (
    <g id={`${idPrefix}-character-root`}>
      <defs>
        <linearGradient id={hornGradId} x1="0" y1="1" x2="0.15" y2="0">
          <stop offset="0%" stopColor={palette.hornBase} />
          <stop offset="50%" stopColor={palette.hornBase} />
          <stop offset="100%" stopColor={palette.hornTip} />
        </linearGradient>

        <radialGradient id={orbGradId} cx="38%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#ff7b6b" />
          <stop offset="55%" stopColor={palette.sunDisc} />
          <stop offset="100%" stopColor="#9e1515" />
        </radialGradient>

        <radialGradient id={lanternGradId} cx="42%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#fff7cc" />
          <stop offset="52%" stopColor={palette.lanternCore} />
          <stop offset="100%" stopColor={palette.lanternRib} />
        </radialGradient>
      </defs>

      {/* Exploded mode depth guide labels */}
      {config.exploded && (() => {
        const labelFill =
          config.backdrop === 'parchment' || config.backdrop === 'checker'
            ? '#1c1917'
            : '#ffffff';
        return (
          <g opacity="0.92">
            <line
              x1="-295"
              y1="142"
              x2="335"
              y2="142"
              stroke={labelFill}
              strokeWidth="1.4"
              strokeDasharray="5 6"
              opacity="0.5"
            />
            <text x="-255" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill={labelFill}>
              1. Bóng
            </text>
            <text x="-185" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill={labelFill}>
              2. Xoáy mực
            </text>
            <text x="-42" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill={labelFill}>
              3. 3 Rồng
            </text>
            <text x="112" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill={labelFill}>
              4. Thân áo
            </text>
            <text x="214" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill={labelFill}>
              5. Tóc/Sừng
            </text>
            <text x="304" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill={labelFill}>
              7. Điểm nhấn
            </text>
          </g>
        );
      })()}

      {/* LAYER 1: Ground Placement Tile + Soft Oval Levitation Shadow */}
      {showShadow && (
        <g transform={`translate(${shOff.x} ${shOff.y})`}>
          {includeStageTile && config.showTile && !config.exploded && (
            <g transform="translate(0 120)">
              <rect
                x="-88"
                y="-48"
                width="176"
                height="96"
                rx="10"
                fill="none"
                stroke={palette.tileGlow}
                strokeWidth="14"
                opacity="0.16"
              />
              <rect
                x="-82"
                y="-44"
                width="164"
                height="88"
                rx="6"
                fill={palette.tileGlow}
                fillOpacity="0.14"
                stroke={palette.tileGlow}
                strokeWidth="6"
                opacity="0.58"
              />
              <rect
                x="-78"
                y="-40"
                width="156"
                height="80"
                rx="4"
                fill="none"
                stroke={palette.tileDash}
                strokeWidth="4.2"
                strokeDasharray="11 9"
                strokeLinecap="butt"
              />
            </g>
          )}
          <ellipse
            cx="0"
            cy={config.exploded ? 12 : 112}
            rx={32 * pose.shadowScale}
            ry={10.5 * pose.shadowScale}
            fill="#1f1b16"
            opacity={pose.shadowOpacity}
          />
          <ellipse
            cx="0"
            cy={config.exploded ? 12 : 112}
            rx={20 * pose.shadowScale}
            ry={6.5 * pose.shadowScale}
            fill="#171310"
            opacity={pose.shadowOpacity * 0.65}
          />
        </g>
      )}

      {/* LAYER 2: Dark Ink Vortex & Swirling Sumi-e Wind-Brush Rings */}
      {showAura && (
        <g transform={`translate(${auOff.x} ${auOff.y - 14}) scale(${pose.auraPulse})`}>
          {pose.burstFlash > 0.02 && (
            <circle
              cx="0"
              cy="0"
              r={105 + pose.burstFlash * 95}
              fill="none"
              stroke={palette.rim}
              strokeWidth={10 * (1 - pose.burstFlash * 0.6)}
              opacity={pose.burstFlash * 0.85}
            />
          )}

          <g transform={`rotate(${pose.windOuterAngle})`} opacity="0.82">
            <path
              d="M -126 -14 C -122 -88, -60 -142, 18 -140 C 66 -138, 106 -114, 126 -76 C 96 -106, 60 -122, 12 -122 C -52 -122, -104 -76, -114 -12 Z"
              fill={palette.windArc}
              opacity="0.72"
            />
            <path
              d="M 126 22 C 118 92, 56 142, -20 138 C -66 136, -104 114, -124 82 C -92 106, -56 120, -14 120 C 48 120, 102 78, 114 16 Z"
              fill={palette.windArc}
              opacity="0.62"
            />
            <path
              d="M -104 -72 C -76 -112, -26 -134, 32 -128"
              fill="none"
              stroke={palette.windArc}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M 96 82 C 66 120, 14 134, -44 124"
              fill="none"
              stroke={palette.windArc}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.8"
            />
          </g>

          <g transform={`rotate(${pose.windInnerAngle})`} opacity="0.68">
            <path
              d="M -92 -44 C -72 -92, -18 -114, 32 -102 C 72 -92, 98 -60, 104 -24 C 86 -58, 58 -80, 22 -88 C -26 -96, -68 -74, -92 -44 Z"
              fill={palette.windArc}
              opacity="0.6"
            />
            <path
              d="M 94 40 C 78 88, 24 112, -28 104 C -68 96, -96 70, -106 36 C -86 66, -56 86, -18 92 C 26 100, 66 76, 94 40 Z"
              fill={palette.windArc}
              opacity="0.54"
            />
          </g>

          <g transform={`rotate(${pose.vortexAngle})`}>
            <circle cx="0" cy="-4" r="82" fill={palette.vortexMid} opacity="0.46" />
            <circle cx="0" cy="-4" r="66" fill={palette.vortexCore} opacity="0.86" />
            <path
              d="M -72 -8 C -70 -50, -36 -80, 8 -78 C -20 -68, -42 -48, -50 -16 Z"
              fill={palette.vortexCore}
              opacity="0.92"
            />
            <path
              d="M 72 10 C 68 50, 34 78, -10 76 C 18 66, 40 46, 48 14 Z"
              fill={palette.vortexCore}
              opacity="0.9"
            />
            <path
              d="M -38 -40 C -10 -58, 30 -52, 46 -22 M 40 36 C 12 56, -28 50, -44 20"
              fill="none"
              stroke={palette.windArc}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.42"
            />
          </g>
        </g>
      )}

      {/* LAYER 6 (UNDERLAY): Pure-vector White Sticker Rim Halo */}
      {showRim && (
        <g aria-hidden="true">
          {renderRimLayer(palette.ink, rimExtra + 2.8, 0.24)}
          {renderRimLayer(palette.rim, rimExtra, 1)}
        </g>
      )}

      {/* LAYER 3: Three Eastern Spirit Dragons */}
      {showDragons && config.dragonCount > 0 && (
        <g transform={`translate(${drOff.x} ${drOff.y})`}>
          {config.dragonCount >= 1 && (
            <DragonHeadSVG variant="top" palette={palette} pose={pose.dragons.top} inkWeight={ink} />
          )}
          {config.dragonCount >= 2 && (
            <DragonHeadSVG variant="left" palette={palette} pose={pose.dragons.left} inkWeight={ink} />
          )}
          {config.dragonCount >= 3 && (
            <DragonHeadSVG variant="right" palette={palette} pose={pose.dragons.right} inkWeight={ink} />
          )}
        </g>
      )}

      {/* LAYER 4: Chibi Hero Body, Fur Collar, Wide Gold-Trimmed Haori, Sash, Lantern & Dragon Tail */}
      {showBody && (
        <g transform={`translate(${bdOff.x} ${bdOff.y}) ${heroTransform}`}>
          {/* Graceful curving speckled dragon tail trailing down-left */}
          <g transform={`translate(-8 50) rotate(${pose.tailSway * 0.55})`}>
            <path
              d={tailPath}
              fill={palette.dragonBody}
              stroke={palette.ink}
              strokeWidth={ink}
              strokeLinejoin="round"
            />
            <path
              d="M -22 38 C -30 48, -38 58, -46 70 C -34 66, -22 56, -12 44 Z"
              fill={palette.ink}
            />
            <circle cx="-20" cy="40" r="3" fill={palette.goldBright} />
            <circle cx="-28" cy="50" r="2.6" fill={palette.goldBright} />
            <circle cx="-36" cy="59" r="2.2" fill={palette.gold} />
            <path
              d="M -8 12 L 0 18 M -14 24 L -6 30"
              stroke={palette.ink}
              strokeWidth={inkThin}
              strokeLinecap="round"
            />
          </g>

          {/* Bent floating right leg */}
          <g transform={`translate(10 44) rotate(${-pose.tailSway * 0.3})`}>
            <path
              d={rightLegPath}
              fill={palette.robeBase}
              stroke={palette.ink}
              strokeWidth={ink}
              strokeLinejoin="round"
            />
            <path d="M -6 18 L 6 18 C 4 24, 2 28, -4 28 Z" fill={palette.ink} />
            <path d="M 4 4 L 8 14 L 4 22" fill="none" stroke={palette.gold} strokeWidth={inkThin} />
          </g>

          {/* Flowing inner dark tunic skirt & crimson sash tails */}
          <path
            d={skirtPath}
            fill={palette.tunicDark}
            stroke={palette.ink}
            strokeWidth={ink}
            strokeLinejoin="round"
          />
          <path
            d={`M -8 28 C ${-14 - pose.coatSway * 0.4} 44, ${-18 - pose.coatSway * 0.55} 56, ${-22 - pose.coatSway * 0.6} 68 L -10 62 L -2 30 Z`}
            fill={palette.sash}
            stroke={palette.ink}
            strokeWidth={inkThin}
            strokeLinejoin="round"
          />

          {/* Wide flared Left Haori Sleeve (ivory + gold scalloped embroidery) */}
          <path
            d={leftWingPath}
            fill={palette.robeBase}
            stroke={palette.ink}
            strokeWidth={ink}
            strokeLinejoin="round"
          />
          <path
            d={`M -20 14 C -36 22, ${-44 - pose.coatSway * 0.45} 44, ${-42 - pose.coatSway * 0.6} 58 L -30 54 C -28 40, -24 26, -18 18 Z`}
            fill={palette.robeShadow}
            opacity="0.65"
          />
          <path
            d={`M -18 8 C -36 18, ${-48 - pose.coatSway * 0.4} 38, ${-44 - pose.coatSway * 0.6} 58`}
            fill="none"
            stroke={palette.goldBright}
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d={`M -18 8 C -36 18, ${-48 - pose.coatSway * 0.4} 38, ${-44 - pose.coatSway * 0.6} 58`}
            fill="none"
            stroke={palette.ink}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d={`M ${-34 - pose.coatSway * 0.3} 34 C ${-30 - pose.coatSway * 0.3} 30, ${-24 - pose.coatSway * 0.3} 34, ${-28 - pose.coatSway * 0.3} 42`}
            fill="none"
            stroke={palette.gold}
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Wide flared Right Haori Sleeve */}
          <path
            d={rightWingPath}
            fill={palette.robeBase}
            stroke={palette.ink}
            strokeWidth={ink}
            strokeLinejoin="round"
          />
          <path
            d={`M 18 10 C 34 20, ${44 + pose.coatSway * 0.35} 38, ${42 + pose.coatSway * 0.52} 56`}
            fill="none"
            stroke={palette.goldBright}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d={`M 18 10 C 34 20, ${44 + pose.coatSway * 0.35} 38, ${42 + pose.coatSway * 0.52} 56`}
            fill="none"
            stroke={palette.ink}
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Torso inner robe & cross lapel */}
          <path
            d="M -18 4 L 18 4 L 22 36 L -22 36 Z"
            fill={palette.tunicDark}
            stroke={palette.ink}
            strokeWidth={ink}
            strokeLinejoin="round"
          />
          <path
            d="M -14 4 L 8 28 L -12 30 Z"
            fill={palette.robeBase}
            stroke={palette.ink}
            strokeWidth={inkThin}
            strokeLinejoin="round"
          />
          <path
            d="M 14 4 L -2 26 L 16 28 Z"
            fill={palette.robeShadow}
            stroke={palette.ink}
            strokeWidth={inkThin}
            strokeLinejoin="round"
          />

          {/* Crimson Waist Sash (Obi) */}
          <path
            d="M -21 24 C -8 22, 8 22, 21 24 L 19 35 C 8 33, -8 33, -19 35 Z"
            fill={palette.sash}
            stroke={palette.ink}
            strokeWidth={ink * 0.85}
            strokeLinejoin="round"
          />
          <circle cx="2" cy="29" r="5" fill={palette.sash} stroke={palette.ink} strokeWidth={inkThin} />
          <circle cx="2" cy="29" r="1.9" fill={palette.goldBright} />

          {/* Plush Dark Ink Fur Collar */}
          <path
            d={furCollarPath}
            fill={palette.furBase}
            stroke={palette.ink}
            strokeWidth={ink}
            strokeLinejoin="round"
          />
          <path
            d="M -20 6 C -16 10, -10 10, -6 6 M 8 6 C 12 10, 18 10, 22 6"
            fill="none"
            stroke={palette.furHighlight}
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Swinging Sacred Golden Paper Lantern */}
          <g transform={`translate(34 10) rotate(${pose.lanternSwing})`}>
            <circle cx="-4" cy="-2" r="5.2" fill={palette.skin} stroke={palette.ink} strokeWidth={inkThin} />
            <line x1="0" y1="0" x2="0" y2="8" stroke={palette.gold} strokeWidth="2.2" />
            <path
              d="M 0 30 L -3 42 L 0 40 L 3 42 Z"
              fill={palette.sash}
              stroke={palette.ink}
              strokeWidth={inkThin * 0.7}
              strokeLinejoin="round"
            />
            <circle
              cx="0"
              cy="18"
              r="11.5"
              fill={`url(#${lanternGradId})`}
              stroke={palette.ink}
              strokeWidth={ink * 0.85}
            />
            <path
              d="M -11 18 L 11 18 M -9 13 L 9 13 M -9 23 L 9 23 M 0 7 C -5 13, -5 23, 0 29 M 0 7 C 5 13, 5 23, 0 29"
              fill="none"
              stroke={palette.lanternRib}
              strokeWidth="1.25"
            />
            <rect x="-5.5" y="6" width="11" height="3.2" rx="1" fill={palette.ink} />
            <rect x="-4.5" y="28" width="9" height="2.8" rx="1" fill={palette.ink} />
          </g>
        </g>
      )}

      {/* LAYER 5: Serene Chibi Face, Feathery Split White/Black Hair & Graceful Crescent Horns */}
      {showHair && (
        <g transform={`translate(${hhOff.x} ${hhOff.y}) ${heroTransform}`}>
          <path
            d={backHairPath}
            fill={palette.hairDark}
            stroke={palette.ink}
            strokeWidth={ink}
            strokeLinejoin="round"
          />

          {/* Graceful outward-curving crescent oni horns with clear breathing room */}
          <path
            d={leftHornPath}
            fill={`url(#${hornGradId})`}
            stroke={palette.ink}
            strokeWidth={ink * 0.88}
            strokeLinejoin="round"
          />
          <path
            d={rightHornPath}
            fill={`url(#${hornGradId})`}
            stroke={palette.ink}
            strokeWidth={ink * 0.88}
            strokeLinejoin="round"
          />
          <path d="M -18 -58 L -20 -70" stroke={palette.rim} strokeWidth="1.4" strokeLinecap="round" opacity="0.82" />
          <path d="M 18 -58 L 20 -70" stroke={palette.rim} strokeWidth="1.4" strokeLinecap="round" opacity="0.82" />

          {/* Soft rounded chibi head */}
          <path
            d="M -20 -25 C -22 -10, -14 4, 0 5 C 14 4, 22 -10, 20 -25 C 20 -40, 11 -46, 0 -46 C -11 -46, -20 -40, -20 -25 Z"
            fill={palette.skin}
            stroke={palette.ink}
            strokeWidth={ink * 0.92}
            strokeLinejoin="round"
          />
          <path
            d="M -18 -23 C -10 -18, 10 -18, 18 -23 L 18 -34 L -18 -34 Z"
            fill={palette.skinShadow}
            opacity="0.65"
          />

          {/* Cool, serene minimalist chibi eyes & tiny soft mouth */}
          <path d="M -12 -14 C -9.5 -15.5, -6.5 -15.5, -4.5 -14" fill="none" stroke={palette.ink} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="-8.2" cy="-12.2" r="2" fill={palette.ink} />
          <circle cx="-8.8" cy="-12.8" r="0.7" fill={palette.rim} />

          <path d="M 4.5 -14 C 6.5 -15.5, 9.5 -15.5, 12 -14" fill="none" stroke={palette.ink} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="8.2" cy="-12.2" r="2" fill={palette.ink} />
          <circle cx="7.6" cy="-12.8" r="0.7" fill={palette.rim} />

          <path d="M -2 -3.8 L 2 -3.8" fill="none" stroke={palette.ink} strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />

          {/* Right hair (ink black) */}
          <path
            d={rightHairPath}
            fill={palette.hairDark}
            stroke={palette.ink}
            strokeWidth={ink * 0.88}
            strokeLinejoin="round"
          />
          {/* Left hair (luminous ivory white) */}
          <path
            d={leftHairPath}
            fill={palette.hairLight}
            stroke={palette.ink}
            strokeWidth={ink * 0.92}
            strokeLinejoin="round"
          />
          <path d="M -24 -30 C -22 -20, -18 -12, -14 -4 C -14 -16, -16 -26, -18 -34 Z" fill={palette.hairShadow} />
          {/* Thin crimson accent hair strand */}
          <path d="M -16 -38 C -12 -30, -8 -22, -4 -14" fill="none" stroke={palette.hornTip} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 10 -44 C 18 -36, 22 -24, 22 -14" fill="none" stroke={palette.furHighlight} strokeWidth="1.9" strokeLinecap="round" opacity="0.65" />
        </g>
      )}

      {/* LAYER 7: Iconic Floating Red Sun Disc (in open upper-left space) & Cloud Wisps */}
      {showHighlights && (
        <g transform={`translate(${hlOff.x} ${hlOff.y})`}>
          <g transform={`translate(${config.exploded ? 0 : orbX} ${config.exploded ? -42 : orbY}) scale(${pose.orbScale})`}>
            <circle cx="0" cy="0" r="24" fill={palette.sunDisc} opacity="0.22" />
            <circle cx="0" cy="0" r="14.5" fill={`url(#${orbGradId})`} />
            <circle cx="-4" cy="-4" r="3.6" fill="#ffd8d1" opacity="0.65" />
          </g>

          {[
            {
              x: config.exploded ? -12 : Math.cos(wisp1Rad) * 124,
              y: config.exploded ? 6 : Math.sin(wisp1Rad) * 88 - 14,
              s: 1,
              r: (wisp1Rad * 180) / Math.PI + 65,
            },
            {
              x: config.exploded ? 14 : Math.cos(wisp2Rad) * 130,
              y: config.exploded ? 32 : Math.sin(wisp2Rad) * 94 - 10,
              s: 0.78,
              r: (wisp2Rad * 180) / Math.PI + 50,
            },
            {
              x: config.exploded ? -8 : Math.cos(wisp3Rad) * 114,
              y: config.exploded ? -16 : Math.sin(wisp3Rad) * 76 - 20,
              s: 0.7,
              r: (wisp3Rad * 180) / Math.PI + 80,
            },
          ].map((w, idx) => (
            <g key={idx} transform={`translate(${w.x} ${w.y}) rotate(${w.r}) scale(${w.s})`} opacity="0.92">
              <path
                d="M -6 -2 C -10 -12, 4 -14, 6 -4 C 8 4, 2 14, -10 18 C -2 10, -2 4, -6 -2 Z"
                fill={palette.wisp}
                stroke={palette.ink}
                strokeWidth="1.2"
                strokeOpacity="0.45"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="-5" r="2.2" fill={palette.rim} />
            </g>
          ))}

          {(config.animation === 'roar' || config.animation === 'burst') && (
            <g opacity={config.animation === 'burst' ? 0.9 : 0.7}>
              <circle cx="-84" cy="-90" r="3.4" fill={palette.goldBright} />
              <circle cx="92" cy="-76" r="2.8" fill={palette.sunDisc} />
              <circle cx="122" cy="48" r="3.2" fill={palette.goldBright} />
              <circle cx="-118" cy="54" r="2.8" fill={palette.sunDisc} />
            </g>
          )}
        </g>
      )}
    </g>
  );
}
