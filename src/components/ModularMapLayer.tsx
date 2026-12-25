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

/** Crisp SVG arched wooden plank or medieval stone bridge aligned squarely over road×river crossings */
function BridgeGraphic({ br }: { br: ModularBridge }) {
  const halfW = br.width * 0.5;
  if (br.kind === 'stone') {
    return (
      <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`}>
        <rect x={-halfW + 3} y="-30" width={br.width - 4} height="70" rx="8" fill="rgba(16, 18, 22, 0.36)" />
        <rect
          x={-halfW}
          y="-34"
          width={br.width}
          height="68"
          rx="6"
          fill="#c4b9a6"
          stroke={INK}
          strokeWidth="3"
        />
        {[-28, -10, 8, 26].map((px) => (
          <line key={px} x1={px} y1="-26" x2={px} y2="26" stroke="rgba(42, 34, 29, 0.25)" strokeWidth="1.6" />
        ))}
        <rect x={-halfW - 4} y="-41" width={br.width + 8} height="10" rx="4" fill="#9a9080" stroke={INK} strokeWidth="2.6" />
        <rect x={-halfW - 4} y="31" width={br.width + 8} height="10" rx="4" fill="#8b8273" stroke={INK} strokeWidth="2.6" />
        {[-halfW, 0, halfW].map((px) => (
          <g key={`post-${px}`}>
            <rect x={px - 6} y="-44" width="12" height="14" rx="3" fill="#b4aa98" stroke={INK} strokeWidth="2.2" />
            <rect x={px - 6} y="30" width="12" height="14" rx="3" fill="#a29785" stroke={INK} strokeWidth="2.2" />
          </g>
        ))}
      </g>
    );
  }

  return (
    <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`}>
      <rect x={-halfW + 3} y="-30" width={br.width - 4} height="70" rx="7" fill="rgba(16, 28, 18, 0.34)" />
      <rect
        x={-halfW}
        y="-34"
        width={br.width}
        height="68"
        rx="5"
        fill="#b8844c"
        stroke={INK}
        strokeWidth="3"
      />
      {[-34, -22, -10, 2, 14, 26].map((px, i) => (
        <g key={px}>
          <rect
            x={px}
            y="-31"
            width="10"
            height="62"
            fill={i % 2 === 0 ? 'rgba(255, 224, 178, 0.14)' : 'rgba(66, 36, 14, 0.12)'}
          />
          <line x1={px} y1="-32" x2={px} y2="32" stroke="rgba(42, 26, 14, 0.42)" strokeWidth="1.6" />
        </g>
      ))}
      <rect x={-halfW - 3} y="-40" width={br.width + 6} height="9" rx="4" fill="#8f5d32" stroke={INK} strokeWidth="2.5" />
      <rect x={-halfW - 3} y="31" width={br.width + 6} height="9" rx="4" fill="#7c4e28" stroke={INK} strokeWidth="2.5" />
      {[-halfW + 2, 0, halfW - 2].map((px) => (
        <g key={`wpost-${px}`}>
          <rect x={px - 5.5} y="-43" width="11" height="13" rx="3" fill="#a8703b" stroke={INK} strokeWidth="2.2" />
          <rect x={px - 5.5} y="30" width="11" height="13" rx="3" fill="#925f31" stroke={INK} strokeWidth="2.2" />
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
