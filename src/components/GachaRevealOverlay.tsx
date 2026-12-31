import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  SINGLE_DRAW_COST,
  TRIPLE_DRAW_COST,
  type DrawnCardResult,
} from '../game/playerMetaStore';
import { LEGENDARY_TOWER_SKILLS } from '../game/legendarySkills';
import { TOWER_RARITIES, type TowerRarityId } from '../game/towerData';
import { playHudClickSound } from '../hud/soundFx';
import { PixelGem } from './PixelIcons';
import { TowerUnit } from './TowerUnit';

interface GachaRevealOverlayProps {
  cards: DrawnCardResult[];
  pullNonce: number;
  soundEnabled: boolean;
  canDraw1: boolean;
  canDraw3: boolean;
  onDrawAgain: (count: 1 | 3) => void;
  onClose: () => void;
}

const RARITY_FX: Record<
  TowerRarityId,
  {
    glow: string;
    rayColor: string;
    rayCount: number;
    sparkleCount: number;
    ringColor: string;
    badgeBg: string;
    title: string;
    stars: number;
  }
> = {
  common: {
    glow: 'rgba(205, 200, 185, 0.42)',
    rayColor: 'rgba(235, 232, 222, 0.35)',
    rayCount: 6,
    sparkleCount: 6,
    ringColor: '#ded7c8',
    badgeBg: 'linear-gradient(180deg, #9c9487 0%, #5e584e 100%)',
    title: 'PHỔ BIẾN',
    stars: 1,
  },
  uncommon: {
    glow: 'rgba(84, 230, 134, 0.56)',
    rayColor: 'rgba(112, 245, 152, 0.48)',
    rayCount: 8,
    sparkleCount: 8,
    ringColor: '#69f093',
    badgeBg: 'linear-gradient(180deg, #52cf76 0%, #247d41 100%)',
    title: 'KHÁ HIẾM',
    stars: 2,
  },
  rare: {
    glow: 'rgba(82, 186, 255, 0.68)',
    rayColor: 'rgba(110, 204, 255, 0.62)',
    rayCount: 10,
    sparkleCount: 10,
    ringColor: '#63ccff',
    badgeBg: 'linear-gradient(180deg, #5bb2ff 0%, #1d5ca8 100%)',
    title: 'HIẾM',
    stars: 3,
  },
  epic: {
    glow: 'rgba(208, 114, 255, 0.78)',
    rayColor: 'rgba(220, 140, 255, 0.72)',
    rayCount: 12,
    sparkleCount: 12,
    ringColor: '#df8cff',
    badgeBg: 'linear-gradient(180deg, #c76bff 0%, #6d1f9e 100%)',
    title: 'SỬ THI',
    stars: 4,
  },
  legendary: {
    glow: 'rgba(255, 214, 72, 0.92)',
    rayColor: 'rgba(255, 224, 92, 0.88)',
    rayCount: 16,
    sparkleCount: 14,
    ringColor: '#ffe366',
    badgeBg: 'linear-gradient(180deg, #ffea78 0%, #cf7a12 100%)',
    title: 'HUYỀN THOẠI',
    stars: 5,
  },
};

function SunburstRays({ color, count, uid }: { color: string; count: number; uid: string }) {
  const gradId = `gacha-ray-fade-${uid}`;
  const rays = useMemo(
    () =>
      Array.from({ length: count }, (_, idx) => {
        const angle = (idx / count) * 360;
        const rad = (angle * Math.PI) / 180;
        const half = (Math.PI / count) * 0.42;
        const r = 130;
        const x1 = 140 + Math.cos(rad - half) * r;
        const y1 = 140 + Math.sin(rad - half) * r;
        const x2 = 140 + Math.cos(rad + half) * r;
        const y2 = 140 + Math.sin(rad + half) * r;
        return `M140 140 L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
      }),
    [count],
  );

  return (
    <svg
      viewBox="0 0 280 280"
      className="gacha-sunburst pointer-events-none h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.95" />
          <stop offset="55%" stopColor={color} stopOpacity="0.45" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {rays.map((d, i) => (
        <path key={i} d={d} fill={`url(#${gradId})`} />
      ))}
    </svg>
  );
}

/**
 * Dramatic Full-Screen Rarity-Scaled Gacha Card Reveal Overlay.
 * - Sealed royal arcane backs charge up & shake → 3D rotateY flip reveal!
 * - Rarity-scaled sunburst rays, expanding shockwave ring, and radial diamond sparkles.
 */
export function GachaRevealOverlay({
  cards,
  pullNonce,
  soundEnabled,
  canDraw1,
  canDraw3,
  onDrawAgain,
  onClose,
}: GachaRevealOverlayProps) {
  const [flipped, setFlipped] = useState<boolean[]>(() => cards.map(() => false));

  useEffect(() => {
    setFlipped(cards.map(() => false));
    const timers: number[] = [];
    cards.forEach((card, idx) => {
      const delay = 460 + idx * 340;
      const t = window.setTimeout(() => {
        setFlipped((prev) => {
          if (prev[idx]) return prev;
          const next = [...prev];
          next[idx] = true;
          return next;
        });
        playHudClickSound(
          soundEnabled,
          card.rarity === 'legendary' || card.rarity === 'epic' ? 'shield' : 'soft',
        );
      }, delay);
      timers.push(t);
    });
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [pullNonce, cards, soundEnabled]);

  const allFlipped = flipped.length === cards.length && flipped.every(Boolean);
  const highestRevealedTier = useMemo<TowerRarityId>(() => {
    const rank: Record<TowerRarityId, number> = {
      common: 0,
      uncommon: 1,
      rare: 2,
      epic: 3,
      legendary: 4,
    };
    let best: TowerRarityId = 'common';
    cards.forEach((c, idx) => {
      if (flipped[idx] && rank[c.rarity] > rank[best]) best = c.rarity;
    });
    return best;
  }, [cards, flipped]);

  const flipSingle = (idx: number) => {
    if (flipped[idx]) return;
    setFlipped((prev) => {
      const next = [...prev];
      next[idx] = true;
      return next;
    });
    const r = cards[idx]?.rarity;
    playHudClickSound(soundEnabled, r === 'legendary' || r === 'epic' ? 'shield' : 'soft');
  };

  const flipAll = () => {
    playHudClickSound(soundEnabled, 'shield');
    setFlipped(cards.map(() => true));
  };

  return (
    <div
      data-gacha-overlay="true"
      className="gacha-reveal-backdrop fixed inset-0 z-[90] flex flex-col items-center justify-between overflow-hidden px-3 py-4 sm:px-6 sm:py-6"
      style={{
        background:
          'radial-gradient(ellipse 75% 60% at 50% 48%, rgba(72, 46, 86, 0.94) 0%, rgba(18, 12, 22, 0.97) 100%)',
        paddingTop: 'max(14px, env(safe-area-inset-top))',
        paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Dramatic Screen-Edge Rarity Vignette on Epic / Legendary pull */}
      {(highestRevealedTier === 'legendary' || highestRevealedTier === 'epic') ? (
        <div
          aria-hidden="true"
          className="gacha-legend-vignette pointer-events-none absolute inset-0"
          style={{
            boxShadow:
              highestRevealedTier === 'legendary'
                ? 'inset 0 0 110px 26px rgba(255, 206, 62, 0.45)'
                : 'inset 0 0 95px 22px rgba(196, 102, 255, 0.36)',
          }}
        />
      ) : null}

      {/* Header Title */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="rounded-full border-2 border-[#ffe282] bg-gradient-to-b from-[#4f3424] to-[#261710] px-5 py-1 text-sm font-black tracking-wide text-[#ffe99e] shadow-lg sm:text-base">
          {cards.length > 1 ? `TRIỆU HỒI ×${cards.length} THẺ THÁP` : 'TRIỆU HỒI THẺ THÁP'}
        </div>
        <p className="mt-1 text-[11px] font-semibold text-[#e6d6c3] sm:text-xs">
          {allFlipped ? 'Bấm Nhận & Đóng hoặc Rút tiếp để nâng cấp đội hình!' : 'Chạm vào thẻ bài để lật mở ánh sáng!'}
        </p>
      </div>

      {/* Cards Showcase Row */}
      <div
        className={`relative z-10 flex w-full max-w-4xl items-center justify-center gap-3 sm:gap-7 ${
          cards.length === 1 ? 'flex-col' : 'flex-row flex-wrap sm:flex-nowrap'
        }`}
      >
        {cards.map((card, idx) => {
          const rDef = TOWER_RARITIES[card.rarity];
          const fx = RARITY_FX[card.rarity];
          const isOpen = Boolean(flipped[idx]);
          const isHigh = card.rarity === 'rare' || card.rarity === 'epic' || card.rarity === 'legendary';

          return (
            <div
              key={`${pullNonce}-${card.towerId}-${idx}`}
              className="relative flex items-center justify-center"
            >
              {/* Expanding Rarity Sunburst & Shockwave Burst behind flipped card */}
              {isOpen ? (
                <>
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${
                      card.rarity === 'legendary'
                        ? 'h-[440px] w-[440px] sm:h-[500px] sm:w-[500px]'
                        : card.rarity === 'epic'
                          ? 'h-[360px] w-[360px] sm:h-[420px] sm:w-[420px]'
                          : isHigh
                            ? 'h-[310px] w-[310px] sm:h-[360px] sm:w-[360px]'
                            : 'h-[245px] w-[245px] sm:h-[285px] sm:w-[285px]'
                    }`}
                  >
                    <SunburstRays color={fx.rayColor} count={fx.rayCount} uid={`${pullNonce}-${idx}-${card.rarity}`} />
                  </div>
                  <div
                    aria-hidden="true"
                    className="gacha-shockwave-ring pointer-events-none absolute left-1/2 top-1/2 h-32 w-32 rounded-full border-4"
                    style={{ borderColor: fx.ringColor }}
                  />
                  {/* Radial Diamond Sparkles */}
                  {Array.from({ length: fx.sparkleCount }, (_, sIdx) => {
                    const ang = (sIdx / fx.sparkleCount) * Math.PI * 2 + idx * 0.4;
                    const dist = (card.rarity === 'legendary' ? 128 : 96) + (sIdx % 3) * 18;
                    const gx = `${Math.round(Math.cos(ang) * dist)}px`;
                    const gy = `${Math.round(Math.sin(ang) * dist)}px`;
                    return (
                      <span
                        key={sIdx}
                        aria-hidden="true"
                        className="gacha-sparkle-dot pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-2.5 rotate-45 rounded-[2px]"
                        style={
                          {
                            backgroundColor: sIdx % 2 === 0 ? '#fffdf0' : fx.ringColor,
                            boxShadow: `0 0 8px ${fx.ringColor}`,
                            '--gx': gx,
                            '--gy': gy,
                          } as CSSProperties
                        }
                      />
                    );
                  })}
                </>
              ) : null}

              {/* 3D Flip Card */}
              <button
                type="button"
                data-gacha-card={idx}
                data-gacha-rarity={card.rarity}
                data-gacha-flipped={isOpen ? 'true' : 'false'}
                onClick={() => flipSingle(idx)}
                className={`gacha-perspective relative cursor-pointer border-0 bg-transparent p-0 focus:outline-none ${
                  cards.length === 1
                    ? 'h-[250px] w-[178px] sm:h-[296px] sm:w-[210px]'
                    : 'h-[205px] w-[132px] sm:h-[272px] sm:w-[190px]'
                }`}
              >
                <div className={`gacha-card-inner ${isOpen ? 'is-flipped' : 'is-charging'}`}>
                  {/* Sealed Ornate Royal Card Back */}
                  <div
                    className="gacha-card-face flex flex-col items-center justify-center border-[3px]"
                    style={{
                      borderColor: isHigh ? fx.ringColor : '#d9b15e',
                      background: 'linear-gradient(155deg, #4b2d5c 0%, #241630 58%, #1a1024 100%)',
                      boxShadow: `0 0 28px ${fx.glow}, inset 0 0 20px rgba(255, 224, 130, 0.2)`,
                    }}
                  >
                    <svg viewBox="0 0 80 80" className="h-14 w-14 sm:h-16 sm:w-16" aria-hidden="true">
                      <circle cx="40" cy="40" r="30" fill="none" stroke={fx.ringColor} strokeWidth="2.5" strokeDasharray="6 4" />
                      <path
                        d="M40 12 L47 32 L68 40 L47 48 L40 68 L33 48 L12 40 L33 32 Z"
                        fill={fx.ringColor}
                        stroke="#1e1226"
                        strokeWidth="2.5"
                      />
                      <circle cx="40" cy="40" r="6" fill="#fffdf2" />
                    </svg>
                    <span className="mt-2 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-[#ffe99e]">
                      CHẠM MỞ
                    </span>
                  </div>

                  {/* Revealed Front Card Face */}
                  <div
                    className="gacha-card-face gacha-card-front flex flex-col items-center justify-between overflow-hidden border-[3.5px] p-2 sm:p-3"
                    style={{
                      borderColor: rDef.borderColor,
                      background: `radial-gradient(circle at 50% 34%, ${fx.glow} 0%, ${rDef.bgTint} 62%, #1d141c 100%)`,
                      boxShadow: `0 0 32px ${fx.glow}, inset 0 2px 0 rgba(255,255,255,0.45), 0 8px 18px rgba(0,0,0,0.48)`,
                    }}
                  >
                    {/* Rarity Ribbon Header */}
                    <div className="gacha-badge-in flex flex-col items-center">
                      <span
                        className="rounded-full border border-[#1d110d] px-2.5 py-0.5 text-[9.5px] font-black tracking-wider text-white shadow sm:text-[10.5px]"
                        style={{
                          background: fx.badgeBg,
                          color: card.rarity === 'legendary' ? '#2c1706' : '#fffdf8',
                        }}
                      >
                        {fx.title}
                      </span>
                      <div className="mt-0.5 flex items-center gap-[1px]" aria-hidden="true">
                        {Array.from({ length: fx.stars }, (_, st) => (
                          <span key={st} className="text-[10px] leading-none text-[#ffe266] sm:text-xs">
                            ★
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Tower Sprite Showcase */}
                    <div className="flex h-[84px] w-[72px] items-center justify-center sm:h-[126px] sm:w-[104px]">
                      <TowerUnit typeId={card.towerId} level={1} rarity={card.rarity} compact={false} />
                    </div>

                    {/* Tower Name & Unlock/Duplicate Tag */}
                    <div className="w-full text-center leading-tight">
                      <div className="truncate text-[11.5px] font-black text-[#fff9e8] drop-shadow sm:text-sm">
                        {card.towerName}
                      </div>
                      {card.rarity === 'legendary' ? (
                        <div className="mt-0.5 truncate text-[9px] font-black text-[#ffe47a] sm:text-[10px]">
                          ★ {LEGENDARY_TOWER_SKILLS[card.towerId].name}
                        </div>
                      ) : null}
                      <div
                        className={`mt-1 inline-block rounded-full border border-black/40 px-2 py-0.5 text-[9.5px] font-extrabold sm:text-[10.5px] ${
                          card.isNewUnlock
                            ? 'bg-gradient-to-b from-[#74eb66] to-[#2e8e30] text-white'
                            : 'bg-[#2a1d17] text-[#ffe178]'
                        }`}
                      >
                        {card.isNewUnlock ? 'THẺ MỚI!' : `Trùng +${card.duplicateGems} Ngọc`}
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom Action Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {!allFlipped ? (
          <button
            type="button"
            data-gacha-flip-all="true"
            onClick={flipAll}
            className="btn-royal-gold inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-5 text-xs font-black sm:h-[44px] sm:text-sm"
          >
            <span>Mở tất cả</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={!canDraw1}
              onClick={() => onDrawAgain(1)}
              className="btn-royal-gold inline-flex h-[40px] cursor-pointer items-center gap-1 rounded-xl px-3.5 text-xs font-black disabled:cursor-not-allowed disabled:opacity-45 sm:h-[44px] sm:px-4 sm:text-sm"
            >
              <PixelGem className="h-3.5 w-3.5" />
              <span>Rút x1 ({SINGLE_DRAW_COST})</span>
            </button>
            <button
              type="button"
              disabled={!canDraw3}
              onClick={() => onDrawAgain(3)}
              className="btn-royal-sapphire inline-flex h-[40px] cursor-pointer items-center gap-1 rounded-xl px-3.5 text-xs font-black disabled:cursor-not-allowed disabled:opacity-45 sm:h-[44px] sm:px-4 sm:text-sm"
            >
              <PixelGem className="h-3.5 w-3.5" />
              <span>Rút x3 ({TRIPLE_DRAW_COST})</span>
            </button>
            <button
              type="button"
              data-gacha-close="true"
              onClick={() => {
                playHudClickSound(soundEnabled, 'soft');
                onClose();
              }}
              className="btn-royal-emerald inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-5 text-xs font-black sm:h-[44px] sm:px-6 sm:text-sm"
            >
              <span>Nhận & Đóng</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
