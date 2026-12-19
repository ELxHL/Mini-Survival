import { useRef, useState } from 'react';
import {
  ArrowUp,
  Backpack,
  Eye,
  Feather,
  Flame,
  Hammer,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Pickaxe,
  Play,
  RotateCcw,
  Settings,
  Sun,
  Sunrise,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BLOCK_LIST } from '../game/blocks';
import { ASSET_MAP, ITEM_LIST, TOOL_LIST, type AssetId, type ToolTier } from '../game/catalog';
import type { HudSnapshot } from '../game/survivalEngine';
import {
  canCraftRecipe,
  countItem,
  CRAFT_RECIPES,
  FUEL_VALUES,
  getSlotDisplayName,
  SMELT_RECIPES,
} from '../game/survivalState';
import { AssetIcon } from './AssetIcons';
import { useTvSpatialNav } from './MenuScreens';

function HeartIcon({ state }: { state: 'full' | 'half' | 'empty' }) {
  return (
    <svg viewBox="0 0 16 16" className="w-3 h-3 md:w-4 md:h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" aria-hidden="true">
      <path
        d="M8 14.2 2.1 8.6A3.7 3.7 0 0 1 7.3 3.4L8 4.1l.7-.7a3.7 3.7 0 0 1 5.2 5.2Z"
        fill="#1a1212"
        stroke="#100b0b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {state !== 'empty' && (
        <path
          d={
            state === 'full'
              ? 'M8 13 3 8.1A2.7 2.7 0 0 1 6.8 4.3L8 5.5l1.2-1.2A2.7 2.7 0 0 1 13 8.1Z'
              : 'M8 13 3 8.1A2.7 2.7 0 0 1 6.8 4.3L8 5.5Z'
          }
          fill="#e23a32"
        />
      )}
      {state !== 'empty' && <circle cx="5.2" cy="5.8" r="0.9" fill="#ff9e96" />}
    </svg>
  );
}

function HungerIcon({ state }: { state: 'full' | 'half' | 'empty' }) {
  return (
    <svg viewBox="0 0 16 16" className="w-3 h-3 md:w-4 md:h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" aria-hidden="true">
      <path
        d="M11.6 3a3.1 3.1 0 0 1 1.4 4.2c-.8 1.5-2.6 2.5-4.3 2.7l-3.1 3.1a1.2 1.2 0 1 1-1.7-1.7l3.1-3.1c.2-1.7 1.2-3.5 2.7-4.3.6-.3 1.3-.3 1.9-.9Z"
        fill="#1c140e"
        stroke="#100b08"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {state !== 'empty' && (
        <circle
          cx="10.4"
          cy="6"
          r={state === 'full' ? 2.6 : 1.5}
          fill="#d98c3a"
        />
      )}
      <circle cx="4.8" cy="11.9" r="1.05" fill={state === 'empty' ? '#4a3d33' : '#f0e4cc'} />
    </svg>
  );
}

interface SurvivalHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouch: boolean;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onSelectSlot: (idx: number) => void;
  onToggleCamera: () => void;
  onOpenBag: () => void;
  onOpenFurnace: () => void;
  onRestMorning: () => void;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onMoveAxis: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onMineHeld: (held: boolean) => void;
  onUse: () => void;
  onJump: () => void;
  onToggleFly: () => void;
}

export function SurvivalHud({
  hud,
  muted,
  showTouch,
  isFullscreen,
  canFullscreen,
  onSelectSlot,
  onToggleCamera,
  onOpenBag,
  onOpenFurnace,
  onRestMorning,
  onToggleFullscreen,
  onToggleMute,
  onPause,
  onMoveAxis,
  onLookDelta,
  onMineHeld,
  onUse,
  onJump,
  onToggleFly,
}: SurvivalHudProps) {
  const [hideRotateHint, setHideRotateHint] = useState(false);

  // Virtual joystick DOM ref (updates transform directly, zero 60Hz React state)
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    const knob = knobRef.current;
    if (!el || !knob) return;
    const r = el.getBoundingClientRect();
    const maxR = r.width * 0.36;
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 1 ? (dx / dist) * (clamped / maxR) : 0;
    const ny = dist > 1 ? (dy / dist) * (clamped / maxR) : 0;
    knob.style.transform = `translate3d(${(nx * maxR).toFixed(1)}px, ${(ny * maxR).toFixed(1)}px, 0)`;
    onMoveAxis(nx, -ny);
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    onMoveAxis(0, 0);
  };

  const ringCircumference = 88;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, hud.mineProgress)));

  return (
    <>
      {/* Hurt feedback edge vignette */}
      <div
        className={`hurt-vignette fixed inset-0 z-10 pointer-events-none transition-opacity duration-150 ${
          hud.hurtAlpha > 0.08 ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Fullscreen touch-look surface behind HUD buttons (touch mode only) */}
      {showTouch && (
        <div
          className="fixed inset-0 z-10 pointer-events-auto"
          onPointerDown={(e) => {
            if (lookPointerId.current !== null) return;
            lookPointerId.current = e.pointerId;
            lookLast.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (lookPointerId.current !== e.pointerId) return;
            const dx = e.clientX - lookLast.current.x;
            const dy = e.clientY - lookLast.current.y;
            lookLast.current = { x: e.clientX, y: e.clientY };
            onLookDelta(dx * 1.65, dy * 1.65);
          }}
          onPointerUp={(e) => {
            if (lookPointerId.current === e.pointerId) lookPointerId.current = null;
          }}
          onPointerCancel={(e) => {
            if (lookPointerId.current === e.pointerId) lookPointerId.current = null;
          }}
        />
      )}

      <div className="fixed inset-0 z-20 pointer-events-none safe-pad flex flex-col justify-between">
        {/* Top Row: minimal shadowed stats left + compact square icon buttons right */}
        <div className="flex items-start justify-between gap-2">
          <div className="rounded-md bg-[#101613]/68 border border-[#f2e8d2]/18 px-2.5 py-1 text-[#faf5e6] leading-tight">
            <div className="font-display text-xs md:text-sm font-bold tracking-tight flex items-center gap-1">
              {hud.isNight ? (
                <Moon className="w-3.5 h-3.5 text-[#b5cef7] shrink-0" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#ffd56b] shrink-0" />
              )}
              <span>
                Ngày {hud.dayCount} · {hud.timeLabel}
              </span>
            </div>
            <div className="font-mono text-[10px] md:text-xs text-[#f0e8d4] tabular-nums">
              {hud.compassLabel} · Y {hud.coords.y}
              {hud.nearestLandmark && (
                <span className="text-[#ffd973]">
                  {' '}· {hud.nearestLandmark.arrow} {hud.nearestLandmark.label} {hud.nearestLandmark.dist}m
                </span>
              )}
            </div>
          </div>

          {/* Ephemeral toast notification */}
          {hud.toast && (
            <div
              key={hud.toast.id}
              className="mc-panel rounded-md px-3 py-1 text-xs font-semibold text-[#faf5e6] text-center max-w-[46vw] truncate"
            >
              {hud.toast.text}
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-1.5">
            {hud.isNight && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Ngủ qua đêm đến sáng"
                title="Ngủ qua đêm"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestMorning();
                }}
                className="mc-btn-amber w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center"
              >
                <Sunrise className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              aria-label="Đổi góc nhìn"
              title="Đổi góc nhìn (V)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              className="mc-btn w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center"
            >
              {hud.cameraView === 'first' ? (
                <User className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mở lò nung"
              title="Lò nung"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenFurnace();
              }}
              className={`relative w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center ${
                hud.furnace.queuedCount > 0 || hud.furnace.outputCount > 0 ? 'mc-btn-amber' : 'mc-btn'
              }`}
            >
              <Flame className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mở túi đồ và chế tạo"
              title="Túi đồ & Chế tạo (E)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBag();
              }}
              className="mc-btn w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center"
            >
              <Backpack className="w-4 h-4" />
            </button>
            {canFullscreen && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Toàn màn hình"
                title="Toàn màn hình"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFullscreen();
                }}
                className="mc-btn w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title="Âm thanh (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="mc-btn w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Tạm dừng"
              title="Tạm dừng (P)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="mc-btn w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Non-blocking portrait rotate hint for phones held vertically */}
        {!hideRotateHint && (
          <div className="portrait:flex hidden pointer-events-auto self-center mc-panel rounded-md px-3 py-1.5 items-center gap-2 text-xs text-[#f6e4b8]">
            <span>Xoay ngang điện thoại để chơi rộng hơn</span>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Đóng gợi ý xoay ngang"
              onClick={() => setHideRotateHint(true)}
              className="text-[#faf5e6] hover:text-[#f4c14b] p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Center Crosshair & Circular Mining Progress Ring */}
        <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="relative w-9 h-9 flex items-center justify-center">
            {hud.mineProgress > 0.02 && (
              <svg viewBox="0 0 36 36" className="absolute inset-0 w-9 h-9 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(10,14,12,0.6)" strokeWidth="3.2" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#f4c14b"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
            )}
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke="#0d120f" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M12 5v14M5 12h14" stroke="#faf7ef" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          {hud.aimLabel && (
            <span className="mt-1 text-[11px] sm:text-xs font-semibold text-[#faf5e6] hud-text-shadow">
              {hud.aimLabel}
            </span>
          )}
        </div>

        {/* Bottom Row: Touch Joystick (left) + Vitals & 9-slot Hotbar (center) + Thumb Actions (right) */}
        <div className="flex items-end justify-between gap-2 w-full">
          {/* Left virtual joystick (touch mode) */}
          <div className={showTouch ? 'w-[90px] md:w-28 shrink-0 flex items-end' : 'hidden'}>
            <div
              ref={joyRef}
              data-testid="touch-joystick"
              aria-label="Cần điều khiển di chuyển"
              className="pointer-events-auto relative w-[84px] h-[84px] md:w-26 md:h-26 rounded-full bg-[#121814]/56 border-2 border-[#f6f0e2]/40 flex items-center justify-center"
              onPointerDown={(e) => {
                e.stopPropagation();
                joyPointerId.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointerId.current !== e.pointerId) return;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (joyPointerId.current === e.pointerId) resetJoystick();
              }}
              onPointerCancel={(e) => {
                if (joyPointerId.current === e.pointerId) resetJoystick();
              }}
            >
              <div
                ref={knobRef}
                className="w-8 h-8 md:w-11 md:h-11 rounded-full bg-[#f4f0e4]/85 border-2 border-[#181e19] shadow-md pointer-events-none"
              />
            </div>
          </div>

          {/* Center Vitals + 9-Slot Hotbar */}
          <div className="flex-1 flex flex-col items-center gap-0.5 md:gap-1 min-w-0">
            <div className="flex items-center justify-between w-full max-w-[340px] md:max-w-[448px] px-0.5">
              {hud.mode === 'survival' ? (
                <>
                  <div className="flex items-center gap-0 md:gap-0.5" aria-label={`Máu ${hud.hp} trên ${hud.maxHp}`}>
                    {Array.from({ length: 10 }, (_, i) => {
                      const val = hud.hp - i * 2;
                      return (
                        <HeartIcon
                          key={i}
                          state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'}
                        />
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-0 md:gap-0.5" aria-label={`Thức ăn ${hud.hunger} trên ${hud.maxHunger}`}>
                    {Array.from({ length: 10 }, (_, i) => {
                      const val = hud.hunger - (9 - i) * 2;
                      return (
                        <HungerIcon
                          key={i}
                          state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'}
                        />
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="w-full text-center text-[11px] md:text-xs font-bold text-[#f4c14b] hud-text-shadow">
                  Sáng tạo{hud.flying ? ' · Đang bay' : ''}
                </div>
              )}
            </div>

            {hud.activeItemName && (
              <div className="text-[10px] md:text-[11px] font-semibold text-[#faf5e6] hud-text-shadow leading-none mb-0.5">
                {hud.activeItemName}
              </div>
            )}

            <div data-testid="hotbar" className="pointer-events-auto flex items-center gap-0.5 md:gap-1">
              {hud.hotbar.map((slot, idx) => {
                const active = idx === hud.selectedSlot;
                return (
                  <button
                    key={idx}
                    type="button"
                    tabIndex={-1}
                    aria-label={slot ? `Ô ${idx + 1}: ${getSlotDisplayName(slot)}` : `Ô trống ${idx + 1}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectSlot(idx);
                    }}
                    className={`relative w-8 h-8 min-[620px]:w-9 min-[620px]:h-9 md:w-11 md:h-11 lg:w-12 lg:h-12 rounded-sm flex items-center justify-center shrink-0 ${
                      active ? 'mc-slot-active z-10' : 'mc-slot'
                    }`}
                  >
                    <span className="hidden md:block absolute top-0.5 left-1 text-[9px] font-mono text-[#bfb7a4] leading-none">
                      {idx + 1}
                    </span>
                    {slot && (
                      <>
                        <AssetIcon
                          id={slot.id}
                          toolTier={slot.tier}
                          className="w-5 h-5 min-[620px]:w-6 min-[620px]:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8"
                        />
                        {slot.count > 1 && hud.mode === 'survival' && (
                          <span className="absolute bottom-0 right-0.5 font-mono text-[9px] md:text-[11px] font-bold text-[#faf7ef] hud-text-shadow tabular-nums leading-none">
                            {slot.count}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right thumb action cluster (touch mode) */}
          <div
            data-testid="touch-actions"
            className={showTouch ? 'w-[96px] md:w-28 shrink-0 flex flex-col items-end gap-1.5 pointer-events-auto' : 'hidden'}
          >
            <div className="flex items-center gap-1.5">
              {hud.mode === 'creative' && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Bật tắt bay"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onToggleFly();
                  }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    hud.flying ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  <Feather className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                aria-label="Nhảy"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="mc-btn w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center"
              >
                <ArrowUp className="w-4 h-4 md:w-5 md:h-5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Đặt hoặc mở"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onUse();
                }}
                className="mc-btn-amber w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center"
              >
                <Hammer className="w-4 h-4 md:w-5 md:h-5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Đào hoặc đánh"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onMineHeld(true);
                }}
                onPointerUp={() => onMineHeld(false)}
                onPointerCancel={() => onMineHeld(false)}
                className="mc-btn-primary w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center"
              >
                <Pickaxe className="w-4 h-4 md:w-5 md:h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

interface BagCraftingModalProps {
  hud: HudSnapshot;
  modalMode?: 'bag' | 'crafting';
  onSelectSlot: (idx: number) => void;
  onEquipBagItem: (bagIndex: number) => void;
  onEquipCreativeAsset: (id: AssetId, tier?: ToolTier) => void;
  onCraft: (recipeKey: string) => void;
  onOpenFurnace: () => void;
  onClose: () => void;
}

export function BagCraftingModal({
  hud,
  modalMode = 'bag',
  onSelectSlot,
  onEquipBagItem,
  onEquipCreativeAsset,
  onCraft,
  onOpenFurnace,
  onClose,
}: BagCraftingModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [group, setGroup] = useState<'basic' | 'tool' | 'build'>(modalMode === 'crafting' ? 'tool' : 'basic');
  const [creativeTab, setCreativeTab] = useState<'block' | 'gear'>('block');
  useTvSpatialNav(ref, true, onClose);

  const recipes = CRAFT_RECIPES.filter((r) => r.group === group);

  const creativeGear: Array<{ id: AssetId; tier?: ToolTier; label: string }> = [
    ...ITEM_LIST.map((i) => ({ id: i.id, label: i.shortName })),
    ...(['wood', 'stone', 'iron', 'gold', 'diamond'] as ToolTier[]).flatMap((tier) =>
      TOOL_LIST.map((t) => ({ id: t.id, tier, label: getSlotDisplayName({ id: t.id, tier, count: 1 }) })),
    ),
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center safe-pad bg-[#081016]/68">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-heading"
        className="mc-panel rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#f2e8d2]/14">
          <h2 id="bag-heading" className="font-display text-base sm:text-lg font-bold text-[#faf5e6] truncate">
            {modalMode === 'crafting'
              ? 'Bàn Chế Tạo'
              : hud.mode === 'creative'
                ? 'Kho sáng tạo & Chế tạo'
                : 'Túi đồ & Chế tạo'}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenFurnace}
              className="mc-btn-amber h-8 px-2.5 rounded-md text-xs font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Lò nung</span>
            </button>
            <button
              type="button"
              aria-label="Đóng túi đồ"
              onClick={onClose}
              className="mc-btn w-8 h-8 rounded-md flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 min-h-0 flex-1 overflow-hidden">
          {/* Left: Crafting */}
          <div className="flex flex-col min-h-0 bg-[#141915] border border-[#3e463d] rounded-md p-2.5">
            <div className="flex items-center gap-1.5 mb-2">
              {([
                ['basic', 'Cơ bản'],
                ['tool', 'Công cụ'],
                ['build', 'Xây dựng'],
              ] as const).map(([g, label]) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroup(g)}
                  className={`flex-1 h-8 rounded-sm text-xs font-bold ${
                    group === g ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="terra-scroll flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {recipes.map((r, idx) => {
                const ok = canCraftRecipe(r, hud.hotbar, hud.bag, hud.mode);
                return (
                  <div
                    key={r.key}
                    className="rounded-sm bg-[#1c221d] border border-[#3b433a] px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AssetIcon id={r.out.id} toolTier={r.out.tier} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#faf5e6] truncate">
                          {getSlotDisplayName({ ...r.out })}
                          {r.out.count > 1 ? ` ×${r.out.count}` : ''}
                        </div>
                        <div className="text-[10px] text-[#b8b09d] truncate">
                          {hud.mode === 'creative'
                            ? 'Miễn phí'
                            : r.inputs
                                .map((inp) => {
                                  const have = countItem(hud.hotbar, hud.bag, inp.id);
                                  return `${ASSET_MAP[inp.id].shortName} ${have}/${inp.count}`;
                                })
                                .join(' · ')}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-tv-autofocus={idx === 0 ? 'true' : undefined}
                      disabled={!ok}
                      onClick={() => onCraft(r.key)}
                      className={`h-8 px-2.5 rounded-sm text-xs font-bold shrink-0 ${
                        ok ? 'mc-btn-primary' : 'mc-btn'
                      }`}
                    >
                      Chế
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Bag or Creative Catalog */}
          <div className="flex flex-col min-h-0 bg-[#141915] border border-[#3e463d] rounded-md p-2.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-[#e6decb]">
                Chọn để gắn vào ô {hud.selectedSlot + 1}
              </span>
              {hud.mode === 'creative' && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCreativeTab('block')}
                    className={`h-7 px-2 rounded-sm text-[11px] font-bold ${
                      creativeTab === 'block' ? 'mc-btn-amber' : 'mc-btn'
                    }`}
                  >
                    Khối
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreativeTab('gear')}
                    className={`h-7 px-2 rounded-sm text-[11px] font-bold ${
                      creativeTab === 'gear' ? 'mc-btn-amber' : 'mc-btn'
                    }`}
                  >
                    Đồ
                  </button>
                </div>
              )}
            </div>

            <div className="terra-scroll flex-1 overflow-y-auto grid grid-cols-5 sm:grid-cols-6 gap-1.5 content-start pr-1">
              {hud.mode === 'creative' ? (
                creativeTab === 'block' ? (
                  BLOCK_LIST.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      title={b.name}
                      aria-label={`Chọn ${b.name}`}
                      onClick={() => onEquipCreativeAsset(b.id)}
                      className="mc-slot aspect-square rounded-sm flex items-center justify-center hover:border-[#f4c14b]"
                    >
                      <AssetIcon id={b.id} className="w-7 h-7" />
                    </button>
                  ))
                ) : (
                  creativeGear.map((g, i) => (
                    <button
                      key={`${g.id}_${g.tier ?? ''}_${i}`}
                      type="button"
                      title={g.label}
                      aria-label={`Chọn ${g.label}`}
                      onClick={() => onEquipCreativeAsset(g.id, g.tier)}
                      className="mc-slot aspect-square rounded-sm flex items-center justify-center hover:border-[#f4c14b]"
                    >
                      <AssetIcon id={g.id} toolTier={g.tier} className="w-7 h-7" />
                    </button>
                  ))
                )
              ) : hud.bag.length === 0 ? (
                <div className="col-span-full py-8 text-center text-xs text-[#a8a08e]">
                  Túi phụ đang trống. Đào thêm khối hoặc mở rương kho báu.
                </div>
              ) : (
                hud.bag.map((slot, idx) => (
                  <button
                    key={`${slot.id}_${idx}`}
                    type="button"
                    title={getSlotDisplayName(slot)}
                    aria-label={`Trang bị ${getSlotDisplayName(slot)}`}
                    onClick={() => onEquipBagItem(idx)}
                    className="mc-slot relative aspect-square rounded-sm flex items-center justify-center hover:border-[#f4c14b]"
                  >
                    <AssetIcon id={slot.id} toolTier={slot.tier} className="w-7 h-7" />
                    {slot.count > 1 && (
                      <span className="absolute bottom-0 right-0.5 font-mono text-[10px] font-bold text-[#faf7ef] hud-text-shadow">
                        {slot.count}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Active Hotbar Picker */}
            <div className="mt-2 pt-2 border-t border-[#3e463d] flex items-center justify-center gap-1">
              {hud.hotbar.map((slot, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Chọn ô thanh nhanh ${idx + 1}`}
                  onClick={() => onSelectSlot(idx)}
                  className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-sm flex items-center justify-center ${
                    idx === hud.selectedSlot ? 'mc-slot-active' : 'mc-slot'
                  }`}
                >
                  {slot && <AssetIcon id={slot.id} toolTier={slot.tier} className="w-5 h-5" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FurnaceModalProps {
  hud: HudSnapshot;
  onAddFuel: (id: AssetId) => void;
  onStartSmelt: (recipeKey: string) => void;
  onCollect: () => void;
  onOpenCrafting: () => void;
  onClose: () => void;
}

export function FurnaceModal({
  hud,
  onAddFuel,
  onStartSmelt,
  onCollect,
  onOpenCrafting,
  onClose,
}: FurnaceModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  useTvSpatialNav(ref, true, onClose);
  const f = hud.furnace;
  const activeRecipe = SMELT_RECIPES.find((r) => r.key === f.recipeKey) ?? null;
  const pct = Math.round(Math.max(0, Math.min(1, f.progress)) * 100);
  const fuelItems: AssetId[] = ['coal_ore', 'oak_log', 'birch_log', 'oak_plank'];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center safe-pad bg-[#081016]/68">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="furnace-heading"
        className="mc-panel rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#f2e8d2]/14">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="w-4 h-4 text-[#ff9f42] shrink-0" />
            <h2 id="furnace-heading" className="font-display text-base sm:text-lg font-bold text-[#faf5e6] truncate">
              Lò Nung
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCrafting}
              className="mc-btn h-8 px-2.5 rounded-md text-xs font-bold whitespace-nowrap"
            >
              Bàn Chế Tạo
            </button>
            <button
              type="button"
              aria-label="Đóng lò nung"
              onClick={onClose}
              className="mc-btn w-8 h-8 rounded-md flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 min-h-0 flex-1 overflow-hidden">
          {/* Left: Smelt status + Fuel */}
          <div className="flex flex-col gap-3 bg-[#141915] border border-[#3e463d] rounded-md p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col items-center gap-1">
                <div className="mc-slot w-12 h-12 rounded-sm flex items-center justify-center relative">
                  {activeRecipe && <AssetIcon id={activeRecipe.inputId} className="w-8 h-8" />}
                  {f.queuedCount > 0 && (
                    <span className="absolute bottom-0 right-1 font-mono text-[10px] font-bold text-[#faf7ef] hud-text-shadow">
                      {f.queuedCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-[#b8b09d]">Nguyên liệu</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-1 px-1">
                <div
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Tiến độ nung ${pct}%`}
                  className="w-full h-3 rounded-sm bg-[#1a201b] border border-[#4a5248] p-0.5 flex items-center gap-0.5"
                >
                  {Array.from({ length: 10 }, (_, idx) => (
                    <div
                      key={idx}
                      className={`h-full flex-1 rounded-[1px] transition-colors duration-150 ${
                        pct >= (idx + 1) * 10 ? 'bg-[#f49d37]' : 'bg-[#2a332c]'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-[11px] font-bold text-[#f4c14b] tabular-nums">
                  {f.queuedCount > 0 ? (f.fuelUnits > 0 ? `${pct}%` : 'Cần nhiên liệu') : 'Đang chờ'}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1">
                <div className="mc-slot w-12 h-12 rounded-sm flex items-center justify-center relative">
                  {f.outputId && f.outputCount > 0 && <AssetIcon id={f.outputId} className="w-8 h-8" />}
                  {f.outputCount > 0 && (
                    <span className="absolute bottom-0 right-1 font-mono text-[10px] font-bold text-[#faf7ef] hud-text-shadow">
                      {f.outputCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-[#b8b09d]">Thành phẩm</span>
              </div>
            </div>

            {f.outputId && f.outputCount > 0 && (
              <button
                type="button"
                data-tv-autofocus="true"
                onClick={onCollect}
                className="mc-btn-primary h-9 rounded-md text-xs font-bold"
              >
                Nhận {f.outputCount} {ASSET_MAP[f.outputId].shortName}
              </button>
            )}

            <div className="border-t border-[#3e463d] pt-2.5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-[#e6decb]">Nhiên liệu</span>
                <span className="font-mono text-[#ff9f42] font-bold tabular-nums">{f.fuelUnits} lửa</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {fuelItems.map((fid) => {
                  const have = countItem(hud.hotbar, hud.bag, fid);
                  const canUse = hud.mode === 'creative' || have > 0;
                  return (
                    <button
                      key={fid}
                      type="button"
                      disabled={!canUse}
                      onClick={() => onAddFuel(fid)}
                      className={`h-9 px-2 rounded-sm flex items-center justify-between gap-1 text-[11px] font-semibold ${
                        canUse ? 'mc-btn' : 'mc-btn opacity-45'
                      }`}
                    >
                      <span className="flex items-center gap-1 min-w-0 truncate">
                        <AssetIcon id={fid} className="w-4 h-4 shrink-0" />
                        <span className="truncate">{ASSET_MAP[fid].shortName}</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#f4c14b] shrink-0">+{FUEL_VALUES[fid]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-auto rounded-sm bg-[#1a201b] border border-[#343c35] px-2.5 py-2 text-[11px] text-[#c4bca8] leading-relaxed">
              Lò vẫn tiếp tục nung ngay cả khi bạn đóng bảng và đi khám phá. Nút lửa trên màn hình
              sẽ sáng vàng khi có món đang nung hoặc chờ nhận.
            </p>
          </div>

          {/* Right: Smelting recipes */}
          <div className="flex flex-col min-h-0 bg-[#141915] border border-[#3e463d] rounded-md p-2.5">
            <div className="text-xs font-bold text-[#e6decb] mb-2">Chọn nguyên liệu cần nung</div>
            <div className="terra-scroll flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {SMELT_RECIPES.map((r, idx) => {
                const have = countItem(hud.hotbar, hud.bag, r.inputId);
                const canUse = hud.mode === 'creative' || have > 0;
                return (
                  <div
                    key={r.key}
                    className="rounded-sm bg-[#1c221d] border border-[#3b433a] px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AssetIcon id={r.outputId} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#faf5e6] truncate">{r.label}</div>
                        <div className="text-[10px] text-[#b8b09d] truncate">
                          {hud.mode === 'creative' ? 'Miễn phí' : `Đang có ${have} ${ASSET_MAP[r.inputId].shortName}`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-tv-autofocus={idx === 0 && !f.outputCount ? 'true' : undefined}
                      disabled={!canUse}
                      onClick={() => onStartSmelt(r.key)}
                      className={`h-8 px-2.5 rounded-sm text-xs font-bold shrink-0 ${
                        canUse ? 'mc-btn-amber' : 'mc-btn'
                      }`}
                    >
                      Nung
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SurvivalPauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenSettings: () => void;
  onSaveAndExit: () => void;
}

export function SurvivalPauseModal({
  hud,
  onResume,
  onOpenSettings,
  onSaveAndExit,
}: SurvivalPauseModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  useTvSpatialNav(ref, true, onResume);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad bg-[#081016]/66">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="surv-pause-title"
        className="mc-panel rounded-lg w-full max-w-xs sm:max-w-sm p-5 flex flex-col gap-4"
      >
        <div className="text-center">
          <h2 id="surv-pause-title" className="font-display text-xl font-bold text-[#faf5e6]">
            Tạm dừng
          </h2>
          <p className="text-xs text-[#c4bca8] mt-0.5 truncate">
            {hud.worldName} · Seed {hud.seedText}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 border-y border-[#f2e8d2]/12 py-2.5 text-center">
          <div>
            <div className="text-[10px] text-[#afa794]">Ngày</div>
            <div className="font-mono text-base font-bold text-[#faf5e6] tabular-nums">{hud.dayCount}</div>
          </div>
          <div>
            <div className="text-[10px] text-[#afa794]">Đã đào</div>
            <div className="font-mono text-base font-bold text-[#7ec966] tabular-nums">{hud.blocksMined}</div>
          </div>
          <div>
            <div className="text-[10px] text-[#afa794]">Quái hạ</div>
            <div className="font-mono text-base font-bold text-[#f4c14b] tabular-nums">{hud.mobsDefeated}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-tv-autofocus="true"
            onClick={onResume}
            className="mc-btn-primary h-10 rounded-md font-bold text-sm flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Tiếp tục</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="mc-btn h-10 rounded-md font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Settings className="w-4 h-4" />
            <span>Cài đặt</span>
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="mc-btn h-10 rounded-md font-semibold text-sm text-[#e6decb]"
          >
            Lưu &amp; Về menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  stats: { dayCount: number; blocksMined: number; mobsDefeated: number };
  onRespawn: () => void;
  onExitMenu: () => void;
}

export function GameOverModal({ stats, onRespawn, onExitMenu }: GameOverModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  useTvSpatialNav(ref, true);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad bg-[#240a0a]/72">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="mc-panel rounded-lg w-full max-w-xs sm:max-w-sm p-5 flex flex-col gap-4 text-center"
      >
        <h2 id="gameover-title" className="font-display text-2xl font-extrabold text-[#f2786d]">
          Bạn đã gục ngã
        </h2>
        <div className="grid grid-cols-3 gap-2 border-y border-[#f2e8d2]/12 py-2.5">
          <div>
            <div className="text-[10px] text-[#afa794]">Ngày</div>
            <div className="font-mono text-base font-bold text-[#faf5e6] tabular-nums">{stats.dayCount}</div>
          </div>
          <div>
            <div className="text-[10px] text-[#afa794]">Đã đào</div>
            <div className="font-mono text-base font-bold text-[#7ec966] tabular-nums">{stats.blocksMined}</div>
          </div>
          <div>
            <div className="text-[10px] text-[#afa794]">Quái hạ</div>
            <div className="font-mono text-base font-bold text-[#f4c14b] tabular-nums">{stats.mobsDefeated}</div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-tv-autofocus="true"
            onClick={onRespawn}
            className="mc-btn-primary h-10 rounded-md font-bold text-sm flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Hồi sinh</span>
          </button>
          <button
            type="button"
            onClick={onExitMenu}
            className="mc-btn h-10 rounded-md font-semibold text-sm"
          >
            Về menu chính
          </button>
        </div>
      </div>
    </div>
  );
}
