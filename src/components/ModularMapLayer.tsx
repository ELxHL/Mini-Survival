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

/** Smooth 2D cel-shaded wooden plank or medieval stone bridge aligned over road×river crossings */
function BridgeGraphic({ br }: { br: ModularBridge }) {
  const halfW = br.width * 0.5;
  if (br.kind === 'stone') {
    return (
      <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`} strokeLinejoin="round">
        <rect x={-halfW + 4} y="-28" width={br.width} height="68" rx="10" fill="rgba(22, 18, 14, 0.34)" />
        <rect x={-halfW} y="-34" width={br.width} height="68" rx="8" fill="#a8a092" stroke={INK} strokeWidth="3.5" />
        <rect x={-halfW + 4} y="-28" width={br.width - 8} height="16" rx="4" fill="#c7bfb0" opacity="0.55" />
        {[-26, -8, 10, 28].map((px) => (
          <line key={px} x1={px} y1="-32" x2={px} y2="32" stroke="#6f6a64" strokeWidth="2.5" />
        ))}
        <rect x={-halfW - 4} y="-42" width={br.width + 8} height="12" rx="5" fill="#7a7266" stroke={INK} strokeWidth="3.5" />
        <rect x={-halfW - 4} y="30" width={br.width + 8} height="12" rx="5" fill="#5e5954" stroke={INK} strokeWidth="3.5" />
        {[-halfW - 2, -4, halfW - 6].map((px) => (
          <g key={`post-${px}`}>
            <rect x={px} y="-46" width="12" height="16" rx="4" fill="#bdb5a6" stroke={INK} strokeWidth="2.8" />
            <rect x={px} y="28" width="12" height="16" rx="4" fill="#8d8882" stroke={INK} strokeWidth="2.8" />
          </g>
        ))}
      </g>
    );
  }

  return (
    <g transform={`translate(${br.x}, ${br.y}) rotate(${br.angleDeg})`} strokeLinejoin="round">
      <rect x={-halfW + 5} y="-26" width={br.width} height="68" rx="12" fill="rgba(12, 34, 48, 0.46)" />
      {/* Slight arched outer timber deck bed */}
      <path
        d={`M ${-halfW - 1} -32 Q 0 -38 ${halfW + 1} -32 L ${halfW + 1} 32 Q 0 38 ${-halfW - 1} 32 Z`}
        fill="#663B20"
        stroke="#2B1A12"
        strokeWidth="3.6"
      />
      {[-34, -22, -10, 2, 14, 26].map((px, i) => (
        <g key={px}>
          <rect
            x={px}
            y={i === 2 || i === 3 ? -32 : -30}
            width="10"
            height={i === 2 || i === 3 ? 64 : 60}
            rx="3"
            fill={i % 2 === 0 ? '#C4884A' : '#A66C34'}
            stroke="#3D2414"
            strokeWidth="1.2"
          />
          <rect x={px + 1.2} y={i === 2 || i === 3 ? -30 : -28} width="7.6" height="5.5" rx="1.6" fill="#F2CA88" opacity="0.52" />
          {/* Subtle woodgrain seam */}
          <line x1={px + 3 + (i % 2) * 3} y1="-12" x2={px + 3.5 + (i % 2) * 2} y2="10" stroke="#784620" strokeWidth="1" opacity="0.55" />
          <circle cx={px + 5} cy="-22" r="1.5" fill="#3B2114" />
          <circle cx={px + 5} cy="22" r="1.5" fill="#3B2114" />
        </g>
      ))}
      {/* Draped rope cords connecting posts */}
      <path d={`M ${-halfW + 3} -39 Q ${-halfW * 0.5} -34 0 -39 Q ${halfW * 0.5} -34 ${halfW - 1} -39`} fill="none" stroke="#2B1A12" strokeWidth="4.6" />
      <path d={`M ${-halfW + 3} -39 Q ${-halfW * 0.5} -34 0 -39 Q ${halfW * 0.5} -34 ${halfW - 1} -39`} fill="none" stroke="#E0B673" strokeWidth="2.2" />
      <path d={`M ${-halfW + 3} 37 Q ${-halfW * 0.5} 42 0 37 Q ${halfW * 0.5} 42 ${halfW - 1} 37`} fill="none" stroke="#2B1A12" strokeWidth="4.6" />
      <path d={`M ${-halfW + 3} 37 Q ${-halfW * 0.5} 42 0 37 Q ${halfW * 0.5} 42 ${halfW - 1} 37`} fill="none" stroke="#BA8D4E" strokeWidth="2.2" />
      {/* Side curb logs */}
      <rect x={-halfW - 4} y="-41" width={br.width + 8} height="8.5" rx="4.2" fill="#9A6130" stroke="#2B1A12" strokeWidth="3.2" />
      <rect x={-halfW - 2} y="-39.5" width={br.width + 4} height="3" rx="1.5" fill="#EDC17E" opacity="0.6" />
      <rect x={-halfW - 4} y="32.5" width={br.width + 8} height="8.5" rx="4.2" fill="#5F371C" stroke="#2B1A12" strokeWidth="3.2" />
      {[-halfW - 2, -5, halfW - 7].map((px) => (
        <g key={`wpost-${px}`}>
          <rect x={px} y="-47" width="12" height="15" rx="4.5" fill="#CFA060" stroke="#2B1A12" strokeWidth="2.8" />
          <rect x={px + 2} y="-45" width="8" height="3.8" rx="1.8" fill="#F5D598" opacity="0.65" />
          <rect x={px} y="30" width="12" height="15" rx="4.5" fill="#8C582B" stroke="#2B1A12" strokeWidth="2.8" />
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
        <ellipse cx="0" cy="4" rx={shW * 0.52} ry={shH * 0.65} fill={shadowRgba} />
      ) : null}
      <g transform={`scale(${prop.flipX ? -1 : 1}, 1)`}>
        <image
          href={href}
          x={-prop.w / 2}
          y={prop.isGroundDetail ? -prop.h * 0.68 : -prop.h + 6}
          width={prop.w}
          height={prop.h}
          preserveAspectRatio="xMidYMax meet"
        />
      </g>
    </g>
  );
}

/** Smooth cel-shaded river/lava shimmer streaks moving downstream */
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
  const color = isLava ? '#fff0a0' : '#e6fdfc';
  const count = Math.max(5, Math.min(18, Math.floor(points.length * 0.6)));
  const speed = isLava ? 0.08 : 0.13;

  return (
    <g pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => {
        const u = (i / count + elapsed * speed) % 1;
        const idx = Math.min(points.length - 1, Math.floor(u * (points.length - 1)));
        const pt = points[idx];
        const rx = pt.x + ((i % 3) - 1) * 10;
        const ry = pt.y;
        return (
          <g key={`rip-${i}`}>
            <ellipse cx={rx} cy={ry} rx={8} ry={2.2} fill={color} opacity="0.56" />
            <ellipse cx={rx - 3} cy={ry - 3.5} rx={3.5} ry={1.4} fill={color} opacity="0.34" />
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
