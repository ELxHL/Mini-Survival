import { useEffect, useRef, useState } from 'react';
import {
  bakeModularStageImage,
  getCachedBakedStageUrl,
} from '../game/modularMapBaker';
import { PIXEL_PROP_FRAMES } from '../game/pixelProps';
import { resolveAnimatedFrameIndex } from '../game/spriteStudioStore';
import {
  MOD_MAP_H,
  MOD_MAP_W,
  type ModularBridge,
  type ModularMapData,
  type ModularProp,
} from '../game/modularMapGen';

const INK = '#251b18';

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
        <rect x={-halfW + 4} y="-30" width={br.width} height="68" fill="rgba(22, 18, 14, 0.42)" />
        <rect x={-halfW} y="-34" width={br.width} height="68" fill="#616066" stroke={INK} strokeWidth="4" />
        <rect x={-halfW + 4} y="-30" width={br.width - 8} height="60" fill="#a8a092" />
        {[-26, -8, 10, 28].map((px) => (
          <rect key={px} x={px} y="-30" width="4" height="60" fill="#6f6a64" />
        ))}
        <rect x={-halfW - 4} y="-42" width={br.width + 8} height="12" fill="#7a7266" stroke={INK} strokeWidth="4" />
        <rect x={-halfW - 4} y="30" width={br.width + 8} height="12" fill="#5e5954" stroke={INK} strokeWidth="4" />
        {[-halfW - 2, -4, halfW - 6].map((px) => (
          <g key={`post-${px}`}>
            <rect x={px} y="-46" width="12" height="16" fill="#bdb5a6" stroke={INK} strokeWidth="3" />
            <rect x={px} y="28" width="12" height="16" fill="#8d8882" stroke={INK} strokeWidth="3" />
          </g>
        ))}
      </g>
    );
  }

  return (
    <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`} shapeRendering="crispEdges">
      <rect x={-halfW + 4} y="-30" width={br.width} height="68" fill="rgba(22, 18, 14, 0.4)" />
      <rect x={-halfW} y="-34" width={br.width} height="68" fill="#6b4528" stroke={INK} strokeWidth="4" />
      {[-34, -22, -10, 2, 14, 26].map((px, i) => (
        <g key={px}>
          <rect
            x={px}
            y="-30"
            width="10"
            height="60"
            fill={i % 2 === 0 ? '#96683c' : '#7d5430'}
          />
          <rect x={px} y="-30" width="2" height="60" fill="#3f281b" />
        </g>
      ))}
      <rect x={-halfW - 4} y="-42" width={br.width + 8} height="10" fill="#6b4528" stroke={INK} strokeWidth="4" />
      <rect x={-halfW - 4} y="32" width={br.width + 8} height="10" fill="#4f331d" stroke={INK} strokeWidth="4" />
      {[-halfW - 2, -4, halfW - 6].map((px) => (
        <g key={`wpost-${px}`}>
          <rect x={px} y="-46" width="10" height="14" fill="#c4945a" stroke={INK} strokeWidth="3" />
          <rect x={px} y="30" width="10" height="14" fill="#855a31" stroke={INK} strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}

/** Grounded crisp pixel-art prop sprite (animated for windmill, campfire, lanternPost) */
export function ModularPropSprite({
  prop,
  shadowRgba,
  elapsed,
}: {
  prop: ModularProp;
  shadowRgba: string;
  elapsed: number;
}) {
  const entry = PIXEL_PROP_FRAMES[prop.id];
  const frameIdx =
    entry.frames.length > 1
      ? resolveAnimatedFrameIndex(elapsed + prop.swaySeed * 0.17, entry.frames.length, entry.fps)
      : 0;
  const href = entry.frames[frameIdx];

  // Snap shadow strictly to blocky pixel rectangles matching the sprite base
  const shW = Math.round((prop.w * 0.56) / 4) * 4;
  const shH = Math.max(8, Math.round((prop.h * 0.16) / 4) * 4);

  return (
    <g transform={`translate(${Math.round(prop.x / 2) * 2}, ${Math.round(prop.y / 2) * 2})`}>
      {!prop.isGroundDetail ? (
        <g shapeRendering="crispEdges">
          <rect x={-shW / 2 + 4} y={-shH / 2 + 4} width={shW - 8} height={shH} fill={shadowRgba} />
          <rect x={-shW / 2} y={-shH / 2 + 6} width={shW} height={Math.max(4, shH - 4)} fill={shadowRgba} />
        </g>
      ) : null}
      <g transform={`scale(${prop.flipX ? -1 : 1}, 1)`}>
        <image
          href={href}
          x={-prop.w / 2}
          y={prop.isGroundDetail ? -prop.h * 0.68 : -prop.h + 6}
          width={prop.w}
          height={prop.h}
          preserveAspectRatio="xMidYMax meet"
          style={{ imageRendering: 'pixelated' }}
        />
      </g>
    </g>
  );
}

/** Crisp stepped pixel river/lava shimmer dots moving downstream */
function PixelStreamRipples({
  points,
  isLava,
  elapsed,
}: {
  points: readonly { x: number; y: number }[];
  isLava: boolean;
  elapsed: number;
}) {
  if (points.length < 2) return null;
  const color = isLava ? '#fff0a0' : '#d9f4ff';
  const count = Math.max(5, Math.min(18, Math.floor(points.length * 0.6)));
  const speed = isLava ? 0.08 : 0.13;

  return (
    <g shapeRendering="crispEdges" pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => {
        const u = (i / count + elapsed * speed) % 1;
        const idx = Math.min(points.length - 1, Math.floor(u * (points.length - 1)));
        const pt = points[idx];
        const snapX = Math.round((pt.x + ((i % 3) - 1) * 10) / 4) * 4;
        const snapY = Math.round(pt.y / 4) * 4;
        return (
          <g key={`rip-${i}`}>
            <rect x={snapX - 6} y={snapY - 2} width={12} height={4} fill={color} opacity="0.58" />
            <rect x={snapX - 2} y={snapY - 6} width={4} height={4} fill={color} opacity="0.34" />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Renders the cached offscreen-baked quantized pixel-art terrain,
 * stepped pixel river/lava shimmers, blocky pixel bridges, and
 * 30 cohesive medieval pixel-art scenery props.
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

  return (
    <g>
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

      {map.streamPoints ? (
        <PixelStreamRipples
          points={map.streamPoints}
          isLava={biome.streamKind === 'lava'}
          elapsed={elapsed}
        />
      ) : null}

      {map.bridges.map((br, idx) => (
        <BridgeGraphic key={`br-${idx}`} br={br} />
      ))}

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
