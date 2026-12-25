import { useEffect, useRef, useState } from 'react';
import { GAME_ASSETS } from '../game/assetManifest';
import {
  bakeModularStageImage,
  getCachedBakedStageUrl,
} from '../game/modularMapBaker';
import {
  MOD_MAP_H,
  MOD_MAP_W,
  buildSmoothSvgPath,
  type ModularBridge,
  type ModularMapData,
  type ModularProp,
} from '../game/modularMapGen';

const INK = '#2a221d';

interface ModularMapBaseProps {
  map: ModularMapData;
  elapsed: number;
  bakeKey?: string;
}

/** Crisp pixel-art wooden plank or medieval stone bridge aligned squarely over road×river crossings */
function BridgeGraphic({ br }: { br: ModularBridge }) {
  const halfW = br.width * 0.5;
  if (br.kind === 'stone') {
    return (
      <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`} shapeRendering="crispEdges">
        <rect x={-halfW + 4} y="-30" width={br.width} height="68" fill="rgba(22, 18, 14, 0.38)" />
        <rect x={-halfW} y="-34" width={br.width} height="68" fill="#8f8679" stroke={INK} strokeWidth="4" />
        <rect x={-halfW + 4} y="-30" width={br.width - 8} height="60" fill="#b4aa9a" />
        {[-26, -8, 10, 28].map((px) => (
          <rect key={px} x={px} y="-30" width="4" height="60" fill="#7d7468" />
        ))}
        <rect x={-halfW - 4} y="-42" width={br.width + 8} height="12" fill="#7a7266" stroke={INK} strokeWidth="4" />
        <rect x={-halfW - 4} y="30" width={br.width + 8} height="12" fill="#6b6358" stroke={INK} strokeWidth="4" />
        {[-halfW - 2, -4, halfW - 6].map((px) => (
          <g key={`post-${px}`}>
            <rect x={px} y="-46" width="12" height="16" fill="#a89e8e" stroke={INK} strokeWidth="3" />
            <rect x={px} y="28" width="12" height="16" fill="#948b7c" stroke={INK} strokeWidth="3" />
          </g>
        ))}
      </g>
    );
  }

  return (
    <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`} shapeRendering="crispEdges">
      <rect x={-halfW + 4} y="-30" width={br.width} height="68" fill="rgba(22, 18, 14, 0.36)" />
      <rect x={-halfW} y="-34" width={br.width} height="68" fill="#8a5e34" stroke={INK} strokeWidth="4" />
      {[-34, -22, -10, 2, 14, 26].map((px, i) => (
        <g key={px}>
          <rect
            x={px}
            y="-30"
            width="10"
            height="60"
            fill={i % 2 === 0 ? '#a37141' : '#906136'}
          />
          <rect x={px} y="-30" width="2" height="60" fill="#593a1f" />
        </g>
      ))}
      <rect x={-halfW - 4} y="-42" width={br.width + 8} height="10" fill="#6e4827" stroke={INK} strokeWidth="4" />
      <rect x={-halfW - 4} y="32" width={br.width + 8} height="10" fill="#5e3d20" stroke={INK} strokeWidth="4" />
      {[-halfW - 2, -4, halfW - 6].map((px) => (
        <g key={`wpost-${px}`}>
          <rect x={px} y="-46" width="10" height="14" fill="#9e6d3e" stroke={INK} strokeWidth="3" />
          <rect x={px} y="30" width="10" height="14" fill="#855a31" stroke={INK} strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}

/** Grounded AI prop sprite with biome-tinted elliptical contact shadow and gentle breeze sway */
export function ModularPropSprite({
  prop,
  shadowRgba,
  elapsed,
}: {
  prop: ModularProp;
  shadowRgba: string;
  elapsed: number;
}) {
  const href = GAME_ASSETS.props[prop.id];
  const isTree =
    prop.id === 'treeOak' ||
    prop.id === 'treeBlossom' ||
    prop.id === 'treePine' ||
    prop.id === 'snowPine' ||
    prop.id === 'autumnTree' ||
    prop.id === 'swampWillow';
  const swayDeg = isTree ? Math.sin(elapsed * 1.45 + prop.swaySeed) * 1.6 : 0;

  return (
    <g transform={`translate(${prop.x}, ${prop.y})`}>
      {!prop.isGroundDetail ? (
        <ellipse
          cx="2"
          cy="2"
          rx={(prop.w * 0.34).toFixed(1)}
          ry={(prop.h * 0.12).toFixed(1)}
          fill={shadowRgba}
        />
      ) : null}
      <g transform={`rotate(${swayDeg.toFixed(2)}) scale(${prop.flipX ? -1 : 1}, 1)`}>
        <image
          href={href}
          x={-prop.w / 2}
          y={prop.isGroundDetail ? -prop.h * 0.65 : -prop.h + 6}
          width={prop.w}
          height={prop.h}
          preserveAspectRatio="xMidYMax meet"
          style={{ imageRendering: 'pixelated', filter: 'contrast(1.06) saturate(0.84)' }}
        />
      </g>
    </g>
  );
}

/**
 * Renders the cached offscreen-baked AI-textured terrain (1 fast image blit),
 * live animated river/lava shimmer highlights, crisp auto-aligned bridges, and
 * grounded ground-detail scenery props.
 */
export function ModularMapBase({ map, elapsed, bakeKey }: ModularMapBaseProps) {
  const { biome } = map;
  const fullKey = `${map.stage}:${bakeKey ?? 'default'}`;
  const mapRef = useRef(map);
  mapRef.current = map;

  const [bakedState, setBakedState] = useState<{ key: string; url: string | null }>(() => ({
    key: fullKey,
    url: getCachedBakedStageUrl(map.stage, bakeKey),
  }));

  useEffect(() => {
    const curMap = mapRef.current;
    const existing = getCachedBakedStageUrl(curMap.stage, bakeKey);
    if (existing) {
      setBakedState((prev) =>
        prev.key === fullKey && prev.url === existing ? prev : { key: fullKey, url: existing },
      );
      return;
    }

    let cancelled = false;
    bakeModularStageImage(curMap, bakeKey)
      .then((url) => {
        if (!cancelled) setBakedState({ key: fullKey, url });
      })
      .catch(() => {
        // Leave solid backdrop color if texture loading fails unexpectedly
      });

    return () => {
      cancelled = true;
    };
  }, [fullKey, bakeKey]);

  const activeUrl =
    bakedState.key === fullKey ? bakedState.url : getCachedBakedStageUrl(map.stage, bakeKey);
  const streamPath = map.streamPoints ? buildSmoothSvgPath(map.streamPoints) : null;

  return (
    <g>
      {/* Fast single-blit cached terrain image (ground + organic patches + river/lava + roads + clearings) */}
      <rect x="0" y="0" width={MOD_MAP_W} height={MOD_MAP_H} fill={biome.backdropHex} />
      {activeUrl ? (
        <image
          href={activeUrl}
          x="0"
          y="0"
          width={MOD_MAP_W}
          height={MOD_MAP_H}
          preserveAspectRatio="none"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : null}

      {/* Lightweight live animated river / lava shimmer ripples */}
      {streamPath ? (
        <path
          d={streamPath}
          fill="none"
          stroke={biome.streamKind === 'lava' ? 'rgba(255, 240, 150, 0.44)' : 'rgba(255, 255, 255, 0.4)'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="16 28"
          strokeDashoffset={(-elapsed * (biome.streamKind === 'lava' ? 24 : 36)).toFixed(1)}
        />
      ) : null}

      {/* Auto-aligned arched bridges strictly over every road × stream crossing */}
      {map.bridges.map((br, idx) => (
        <BridgeGraphic key={`br-${idx}`} br={br} />
      ))}

      {/* Ground-detail props (flowers, daisies, ferns, mushrooms, lily ponds) */}
      {map.props
        .filter((p) => p.isGroundDetail)
        .map((prop, i) => (
          <ModularPropSprite
            key={`gd-${i}`}
            prop={prop}
            shadowRgba={biome.shadowRgba}
            elapsed={elapsed}
          />
        ))}
    </g>
  );
}
