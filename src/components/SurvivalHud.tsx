import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Backpack,
  Check,
  Eye,
  Feather,
  Flame,
  Hammer,
  Maximize2,
  Minimize2,
  Moon,
  PackageOpen,
  Pause,
  Pickaxe,
  Play,
  RotateCcw,
  Settings,
  Sun,
  Sunrise,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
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
  type ActiveChestModalState,
  type InventorySlot,
} from '../game/survivalState';
import { AssetIcon } from './AssetIcons';
import { useTvSpatialNav } from './MenuScreens';

const DURABILITY_WIDTH_CLASSES = [
  'w-[8%]',
  'w-1/6',
  'w-1/4',
  'w-1/3',
  'w-2/5',
  'w-1/2',
  'w-3/5',
  'w-2/3',
  'w-3/4',
  'w-5/6',
  'w-11/12',
  'w-full',
] as const;

function getDurabilityBar(slot: InventorySlot | null): { widthClass: string; colorClass: string } | null {
  if (!slot || !slot.maxDurability || slot.durability === undefined) return null;
  const ratio = Math.max(0, Math.min(1, slot.durability / slot.maxDurability));
  if (ratio >= 0.999) return null; // keep fresh tools clean; show bar as soon as worn
  const bucket = Math.min(
    DURABILITY_WIDTH_CLASSES.length - 1,
    Math.max(0, Math.round(ratio * (DURABILITY_WIDTH_CLASSES.length - 1))),
  );
  const colorClass =
    ratio > 0.5 ? 'bg-[#5ad64c]' : ratio > 0.25 ? 'bg-[#f4b938]' : 'bg-[#f05044]';
  return { widthClass: DURABILITY_WIDTH_CLASSES[bucket], colorClass };
}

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
  showTvDpad?: boolean;
  isTv?: boolean;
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
  onTurnAxis?: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onCanvasTap: (clientX: number, clientY: number) => void;
  onStartTouchMine: (clientX: number, clientY: number) => void;
  onMoveTouchMine: (clientX: number, clientY: number) => void;
  onStopTouchMine: () => void;
  onMineHeld: (held: boolean) => void;
  onUse: () => void;
  onJump: () => void;
  onToggleFly: () => void;
  onToggleSprint: () => void;
  showFps?: boolean;
}

type PadDir = 'up' | 'down' | 'left' | 'right';

export function SurvivalHud({
  hud,
  muted,
  showTouch,
  showTvDpad = false,
  isTv = false,
  showFps = true,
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
  onTurnAxis,
  onLookDelta,
  onCanvasTap,
  onStartTouchMine,
  onMoveTouchMine,
  onStopTouchMine,
  onMineHeld,
  onUse,
  onJump,
  onToggleFly,
  onToggleSprint,
}: SurvivalHudProps) {
  const [hideRotateHint, setHideRotateHint] = useState(false);
  const [touchMiningActive, setTouchMiningActive] = useState(false);

  // Virtual joystick DOM refs (update transform directly, zero 60Hz React state)
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);

  // Direct touch gesture refs: tap = place/interact/attack, hold = mine at finger, drag = look camera
  const touchRingRef = useRef<HTMLDivElement | null>(null);
  const touchPointerId = useRef<number | null>(null);
  const touchStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchMoved = useRef(false);
  const touchHoldActive = useRef(false);
  const touchHoldTimer = useRef<number | null>(null);

  const moveTouchRing = (clientX: number, clientY: number) => {
    const el = touchRingRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${(clientX - 28).toFixed(1)}px, ${(clientY - 28).toFixed(1)}px, 0)`;
  };

  const clearHoldTimer = () => {
    if (touchHoldTimer.current !== null) {
      window.clearTimeout(touchHoldTimer.current);
      touchHoldTimer.current = null;
    }
  };

  const endTouchGesture = () => {
    clearHoldTimer();
    if (touchHoldActive.current) {
      touchHoldActive.current = false;
      setTouchMiningActive(false);
      onStopTouchMine();
    }
    touchPointerId.current = null;
  };

  useEffect(() => {
    return () => {
      if (touchHoldTimer.current !== null) {
        window.clearTimeout(touchHoldTimer.current);
        touchHoldTimer.current = null;
      }
    };
  }, []);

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

  // On-screen 4-button TV D-pad & look pad held-direction sets (zero 60Hz React state)
  const moveDirsRef = useRef<Set<PadDir>>(new Set());
  const turnDirsRef = useRef<Set<PadDir>>(new Set());
  const axisCbRef = useRef({ onMoveAxis, onTurnAxis });
  axisCbRef.current = { onMoveAxis, onTurnAxis };

  const syncMoveDirs = () => {
    const s = moveDirsRef.current;
    axisCbRef.current.onMoveAxis(
      (s.has('right') ? 1 : 0) - (s.has('left') ? 1 : 0),
      (s.has('up') ? 1 : 0) - (s.has('down') ? 1 : 0),
    );
  };

  const syncTurnDirs = () => {
    const s = turnDirsRef.current;
    axisCbRef.current.onTurnAxis?.(
      (s.has('right') ? 1 : 0) - (s.has('left') ? 1 : 0),
      (s.has('up') ? 1 : 0) - (s.has('down') ? 1 : 0),
    );
  };

  const setMoveDir = (dir: PadDir, active: boolean) => {
    const s = moveDirsRef.current;
    if (active) s.add(dir);
    else s.delete(dir);
    syncMoveDirs();
  };

  const setTurnDir = (dir: PadDir, active: boolean) => {
    const s = turnDirsRef.current;
    if (active) s.add(dir);
    else s.delete(dir);
    syncTurnDirs();
  };

  useEffect(() => {
    const clearAll = () => {
      if (moveDirsRef.current.size > 0) {
        moveDirsRef.current.clear();
        axisCbRef.current.onMoveAxis(0, 0);
      }
      if (turnDirsRef.current.size > 0) {
        turnDirsRef.current.clear();
        axisCbRef.current.onTurnAxis?.(0, 0);
      }
    };
    if (!showTvDpad) {
      clearAll();
      return;
    }
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('blur', clearAll);
      clearAll();
    };
  }, [showTvDpad]);

  const showJoystick = showTouch && !showTvDpad;

  const ringCircumference = 132;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, hud.mineProgress)));

  return (
    <>
      {/* Hurt feedback edge vignette */}
      <div
        className={`hurt-vignette fixed inset-0 z-10 pointer-events-none transition-opacity duration-150 ${
          hud.hurtAlpha > 0.08 ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Fullscreen direct-touch surface: tap to place/open/attack, hold to mine right under finger, drag to look */}
      {showTouch && (
        <div
          data-testid="touch-surface"
          className="fixed inset-0 z-10 pointer-events-auto"
          onPointerDown={(e) => {
            if (touchPointerId.current !== null) return;
            touchPointerId.current = e.pointerId;
            touchStartPos.current = { x: e.clientX, y: e.clientY };
            touchLastPos.current = { x: e.clientX, y: e.clientY };
            touchMoved.current = false;
            touchHoldActive.current = false;
            try {
              try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore browsers without pointer capture
            }
            } catch {
              // Ignore browsers without pointer capture
            }
            moveTouchRing(e.clientX, e.clientY);
            clearHoldTimer();
            const startX = e.clientX;
            const startY = e.clientY;
            touchHoldTimer.current = window.setTimeout(() => {
              touchHoldTimer.current = null;
              if (touchPointerId.current !== null && !touchMoved.current) {
                touchHoldActive.current = true;
                setTouchMiningActive(true);
                moveTouchRing(touchLastPos.current.x || startX, touchLastPos.current.y || startY);
                onStartTouchMine(touchLastPos.current.x || startX, touchLastPos.current.y || startY);
              }
            }, 180);
          }}
          onPointerMove={(e) => {
            if (touchPointerId.current !== e.pointerId) return;
            const dx = e.clientX - touchLastPos.current.x;
            const dy = e.clientY - touchLastPos.current.y;
            touchLastPos.current = { x: e.clientX, y: e.clientY };
            if (touchHoldActive.current) {
              moveTouchRing(e.clientX, e.clientY);
              onMoveTouchMine(e.clientX, e.clientY);
              return;
            }
            const totalDist = Math.hypot(
              e.clientX - touchStartPos.current.x,
              e.clientY - touchStartPos.current.y,
            );
            if (totalDist > 12) {
              touchMoved.current = true;
              clearHoldTimer();
            }
            if (touchMoved.current) {
              onLookDelta(dx * 1.65, dy * 1.65);
            }
          }}
          onPointerUp={(e) => {
            if (touchPointerId.current !== e.pointerId) return;
            const wasHold = touchHoldActive.current;
            const wasMoved = touchMoved.current;
            const tapX = e.clientX;
            const tapY = e.clientY;
            endTouchGesture();
            if (!wasHold && !wasMoved) {
              onCanvasTap(tapX, tapY);
            }
          }}
          onPointerCancel={(e) => {
            if (touchPointerId.current === e.pointerId) {
              endTouchGesture();
            }
          }}
        />
      )}

      {/* Floating circular mining progress ring under finger (direct touch mode) */}
      <div
        ref={touchRingRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 z-20 w-14 h-14 pointer-events-none transition-opacity duration-100 ${
          touchMiningActive ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
          <circle cx="28" cy="28" r="21" fill="rgba(14,20,16,0.34)" stroke="rgba(255,248,225,0.45)" strokeWidth="3.5" />
          <circle
            cx="28"
            cy="28"
            r="21"
            fill="none"
            stroke="#f7c948"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
          />
        </svg>
      </div>

      <div className="fixed inset-0 z-20 pointer-events-none safe-pad flex flex-col justify-between">
        {/* Top Row: minimal shadowed stats left + compact square icon buttons right */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-1">
            <div className="mc-panel rounded-md px-2.5 py-1.5 text-[#faf5e6] leading-tight">
              <div className="font-display text-xs md:text-sm font-bold tracking-tight flex items-center gap-1.5">
                {hud.isNight ? (
                  <Moon className="w-3.5 h-3.5 text-[#b5cef7] shrink-0" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#ffd56b] shrink-0" />
                )}
                <span className="truncate">
                  Ngày {hud.dayCount} · {hud.timeLabel} ·{' '}
                  <span className="text-[#b8e6a8]">{hud.biomeName}</span>
                </span>
              </div>
              <div className="font-mono text-[10px] md:text-xs text-[#ece3cd] tabular-nums flex items-center gap-2">
                <span>
                  {hud.compassLabel} · X {hud.coords.x} Y {hud.coords.y} Z {hud.coords.z}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {showFps && (
                <div
                  data-testid="fps-counter"
                  className={`rounded-md bg-[#121614]/88 border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums shadow-md ${
                    hud.fps >= 50
                      ? 'border-[#6ee77a]/50 text-[#9cf5a4]'
                      : hud.fps >= 25
                        ? 'border-[#f4c14b]/50 text-[#ffe082]'
                        : 'border-[#ff6b6b]/55 text-[#ff9f9f]'
                  }`}
                >
                  {hud.fps} FPS
                </div>
              )}
              {hud.lightLevel === 0 && (
                <div
                  data-testid="dark-zone-warning"
                  className="rounded-md bg-[#261a38]/92 border border-[#b48eff]/55 px-2 py-0.5 text-[10px] md:text-[11px] font-semibold text-[#e6d6ff] flex items-center gap-1 shadow-md"
                >
                  <Moon className="w-3 h-3 text-[#d0b3ff] shrink-0" />
                  <span>Tối · Quái có thể xuất hiện</span>
                </div>
              )}
            </div>
          </div>

          {/* Ephemeral toast notification */}
          {hud.toast && (
            <div
              key={hud.toast.id}
              className="mc-panel rounded-md px-3 py-1.5 text-xs font-semibold text-[#faf5e6] text-center max-w-[46vw] truncate"
            >
              {hud.toast.text}
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-1.5">
            {hud.isNight && hud.mode === 'creative' && (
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
              data-testid="hud-sprint-btn"
              aria-pressed={hud.sprinting}
              aria-label={hud.sprinting ? 'Tắt chạy nhanh' : 'Bật chạy nhanh'}
              title={hud.sprinting ? 'Đang chạy nhanh (bấm để đi bộ)' : 'Bật chạy nhanh'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSprint();
              }}
              className={`w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center ${
                hud.sprinting ? 'mc-btn-amber' : 'mc-btn'
              }`}
            >
              <Zap className="w-4 h-4" />
            </button>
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

        {/* Subtle desktop-only center dot (center '+' crosshair removed per user request) */}
        {!showTouch && (
          <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="relative w-12 h-12 flex items-center justify-center">
              {hud.mineProgress > 0.02 && (
                <svg viewBox="0 0 56 56" className="absolute inset-0 w-12 h-12 -rotate-90" aria-hidden="true">
                  <circle cx="28" cy="28" r="21" fill="none" stroke="rgba(10,14,12,0.55)" strokeWidth="4" />
                  <circle
                    cx="28"
                    cy="28"
                    r="21"
                    fill="none"
                    stroke="#f7c948"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
              )}
              <div className="w-2 h-2 rounded-full bg-[#faf7ef]/85 border border-[#0d120f]/80 shadow-sm" />
            </div>
            {hud.aimLabel && (
              <span className="mt-1 text-xs font-semibold text-[#faf5e6] hud-text-shadow">
                {hud.aimLabel}
              </span>
            )}
          </div>
        )}

        {/* Bottom Row: Enlarged Touch Joystick (left) + Vitals & 9-slot Hotbar (center) + Large Thumb Actions (right) */}
        <div className="flex items-end justify-between gap-2 w-full pb-0.5">
          {/* Left 4-button TV D-pad (replaces circular joystick when enabled in Settings) */}
          <div
            data-testid="tv-dpad"
            className={
              showTvDpad
                ? 'pointer-events-auto shrink-0 grid grid-cols-3 gap-0.5 md:gap-1 items-center justify-items-center'
                : 'hidden'
            }
          >
            {(
              [
                { dir: 'up', col: 'col-start-2 row-start-1', arrow: '▲', label: 'Tiến', aria: 'Đi tiến' },
                { dir: 'left', col: 'col-start-1 row-start-2', arrow: '◀', label: 'Trái', aria: 'Đi sang trái' },
                { dir: 'right', col: 'col-start-3 row-start-2', arrow: '▶', label: 'Phải', aria: 'Đi sang phải' },
                { dir: 'down', col: 'col-start-2 row-start-3', arrow: '▼', label: 'Lùi', aria: 'Đi lùi' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.dir}
                type="button"
                tabIndex={-1}
                aria-label={btn.aria}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.currentTarget.blur();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Older browsers without pointer capture still release via pointerleave/up
                  }
                  setMoveDir(btn.dir, true);
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  setMoveDir(btn.dir, false);
                }}
                onPointerCancel={() => setMoveDir(btn.dir, false)}
                onLostPointerCapture={() => setMoveDir(btn.dir, false)}
                onPointerLeave={(e) => {
                  if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    setMoveDir(btn.dir, false);
                  }
                }}
                className={`${btn.col} mc-btn w-[38px] h-[38px] md:w-[54px] md:h-[54px] rounded-md flex flex-col items-center justify-center leading-none select-none`}
              >
                <span className="text-sm md:text-base" aria-hidden="true">
                  {btn.arrow}
                </span>
                <span className="hidden md:block text-[9px] font-bold text-[#e6decb] mt-0.5">
                  {btn.label}
                </span>
              </button>
            ))}
          </div>

          {/* Left virtual joystick (touch mode — comfortable >= 112px size on landscape phones) */}
          <div className={showJoystick ? 'w-[108px] min-[740px]:w-[120px] lg:w-[132px] shrink-0 flex items-end' : 'hidden'}>
            <div
              ref={joyRef}
              data-testid="touch-joystick"
              aria-label="Cần điều khiển di chuyển"
              className="pointer-events-auto relative w-[104px] h-[104px] min-[740px]:w-[116px] min-[740px]:h-[116px] lg:w-[128px] lg:h-[128px] rounded-full bg-[#121814]/62 border-[2.5px] border-[#f6f0e2]/48 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center justify-center"
              onPointerDown={(e) => {
                e.stopPropagation();
                joyPointerId.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore browsers without pointer capture
                }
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
                className="w-11 h-11 min-[740px]:w-12 min-[740px]:h-12 rounded-full bg-[#faf4e4]/90 border-2 border-[#181e19] shadow-lg pointer-events-none"
              />
            </div>
          </div>

          {/* Center Vitals + 9-Slot Hotbar */}
          <div className="flex-1 flex flex-col items-center gap-1 min-w-0">
            {showTouch && hud.aimLabel && (
              <div className="text-[10px] sm:text-xs font-semibold text-[#ffe89e] hud-text-shadow leading-none">
                {hud.aimLabel}
              </div>
            )}

            <div className="flex items-center justify-between w-full max-w-[332px] min-[740px]:max-w-[388px] md:max-w-[448px] px-0.5">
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
              <div className="text-[10px] md:text-[11px] font-semibold text-[#faf5e6] hud-text-shadow leading-none">
                {hud.activeItemName}
              </div>
            )}

            <div data-testid="hotbar" className="pointer-events-auto flex items-center gap-0.5 md:gap-1 bg-[#101613]/58 p-0.5 md:p-1 rounded-md border border-[#f2e8d2]/18">
              {hud.hotbar.map((slot, idx) => {
                const active = idx === hud.selectedSlot;
                const dur = getDurabilityBar(slot);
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
                    className={`relative w-8 h-8 min-[640px]:w-9 min-[640px]:h-9 md:w-11 md:h-11 lg:w-12 lg:h-12 rounded-sm flex items-center justify-center shrink-0 overflow-hidden ${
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
                          className="w-5 h-5 min-[640px]:w-6 min-[640px]:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8"
                        />
                        {slot.count > 1 && hud.mode === 'survival' && (
                          <span className="absolute bottom-0.5 right-0.5 font-mono text-[9px] md:text-[11px] font-bold text-[#faf7ef] hud-text-shadow tabular-nums leading-none">
                            {slot.count}
                          </span>
                        )}
                        {dur && (
                          <div
                            data-testid="tool-durability-bar"
                            className="absolute left-0.5 right-0.5 bottom-0.5 h-[3px] rounded-full bg-[#121614]/88 overflow-hidden pointer-events-none"
                          >
                            <div className={`h-full rounded-full ${dur.widthClass} ${dur.colorClass}`} />
                          </div>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            {isTv && !showTouch && !showTvDpad && (
              <div className="text-[11px] font-medium text-[#f6f0e2]/88 hud-text-shadow leading-none mt-0.5 whitespace-nowrap">
                ▲ ▼ Đi · ◀ ▶ Xoay · Bấm OK đặt/mở · Giữ OK đào · 0 Nhảy · Ch± Đổi ô · Vàng Túi đồ · Back Tạm dừng
              </div>
            )}
          </div>

          {/* Right TV action + camera look pad (shown when 4-button TV D-pad is enabled) */}
          <div
            data-testid="tv-actions"
            className={
              showTvDpad
                ? 'pointer-events-auto shrink-0 flex flex-col items-end gap-1 md:gap-1.5'
                : 'hidden'
            }
          >
            <div className="grid grid-cols-3 gap-0.5 md:gap-1">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Đào hoặc đánh"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.currentTarget.blur();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  onMineHeld(true);
                }}
                onPointerUp={() => onMineHeld(false)}
                onPointerCancel={() => onMineHeld(false)}
                onLostPointerCapture={() => onMineHeld(false)}
                onPointerLeave={(e) => {
                  if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) onMineHeld(false);
                }}
                className="mc-btn-amber w-[38px] h-9 md:w-[54px] md:h-11 rounded-md text-[10px] md:text-xs font-extrabold flex items-center justify-center leading-none"
              >
                Đào
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Đặt hoặc mở"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onUse();
                }}
                className="mc-btn-primary w-[38px] h-9 md:w-[54px] md:h-11 rounded-md text-[10px] md:text-xs font-extrabold flex items-center justify-center leading-none"
              >
                Đặt
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Nhảy"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onJump();
                }}
                className="mc-btn w-[38px] h-9 md:w-[54px] md:h-11 rounded-md text-[10px] md:text-xs font-extrabold flex items-center justify-center leading-none"
              >
                Nhảy
              </button>
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-pressed={hud.sprinting}
              aria-label={hud.sprinting ? 'Tắt chạy nhanh' : 'Bật chạy nhanh'}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.blur();
                onToggleSprint();
              }}
              className={`w-full h-7 md:h-8 rounded-md text-[10px] md:text-xs font-extrabold flex items-center justify-center gap-1 leading-none ${
                hud.sprinting ? 'mc-btn-amber' : 'mc-btn'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{hud.sprinting ? 'Đang chạy' : 'Chạy nhanh'}</span>
            </button>
            <div className="grid grid-cols-3 gap-0.5 md:gap-1 items-center justify-items-center">
              {(
                [
                  { dir: 'up', col: 'col-start-2 row-start-1', arrow: '▲', aria: 'Nhìn lên' },
                  { dir: 'left', col: 'col-start-1 row-start-2', arrow: '◀', aria: 'Quay trái' },
                  { dir: 'right', col: 'col-start-3 row-start-2', arrow: '▶', aria: 'Quay phải' },
                  { dir: 'down', col: 'col-start-2 row-start-3', arrow: '▼', aria: 'Nhìn xuống' },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.dir}
                  type="button"
                  tabIndex={-1}
                  aria-label={btn.aria}
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.blur();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                    setTurnDir(btn.dir, true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setTurnDir(btn.dir, false);
                  }}
                  onPointerCancel={() => setTurnDir(btn.dir, false)}
                  onLostPointerCapture={() => setTurnDir(btn.dir, false)}
                  onPointerLeave={(e) => {
                    if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                      setTurnDir(btn.dir, false);
                    }
                  }}
                  className={`${btn.col} mc-btn w-[38px] h-[34px] md:w-[54px] md:h-[44px] rounded-md text-xs md:text-sm flex items-center justify-center leading-none select-none`}
                >
                  <span aria-hidden="true">{btn.arrow}</span>
                </button>
              ))}
              {hud.mode === 'creative' && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Bật tắt bay"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.blur();
                    onToggleFly();
                  }}
                  className={`col-start-2 row-start-2 w-[34px] h-[30px] md:w-[44px] md:h-[38px] rounded-md flex items-center justify-center ${
                    hud.flying ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  <Feather className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right thumb action cluster (enlarged >= 52px hit targets for comfortable mobile play) */}
          <div
            data-testid="touch-actions"
            className={showJoystick ? 'w-[116px] min-[740px]:w-[126px] lg:w-[136px] shrink-0 flex flex-col items-end gap-2 pointer-events-auto' : 'hidden'}
          >
            <div className="flex items-center gap-2">
              {hud.mode === 'creative' && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Bật tắt bay"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onToggleFly();
                  }}
                  className={`w-[52px] h-[52px] min-[740px]:w-14 min-[740px]:h-14 rounded-full flex items-center justify-center ${
                    hud.flying ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  <Feather className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                aria-pressed={hud.sprinting}
                aria-label={hud.sprinting ? 'Tắt chạy nhanh' : 'Bật chạy nhanh'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onToggleSprint();
                }}
                className={`w-[48px] h-[48px] min-[740px]:w-12 min-[740px]:h-12 rounded-full flex items-center justify-center ${
                  hud.sprinting ? 'mc-btn-amber' : 'mc-btn'
                }`}
              >
                <Zap className="w-5 h-5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Nhảy"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="mc-btn w-[52px] h-[52px] min-[740px]:w-14 min-[740px]:h-14 rounded-full flex items-center justify-center"
              >
                <ArrowUp className="w-6 h-6" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Đặt hoặc mở"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onUse();
                }}
                className="mc-btn-amber w-[52px] h-[52px] min-[740px]:w-14 min-[740px]:h-14 rounded-full flex items-center justify-center"
              >
                <Hammer className="w-5 h-5" />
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
                className="mc-btn-primary w-[56px] h-[56px] min-[740px]:w-[60px] min-[740px]:h-[60px] rounded-full flex items-center justify-center"
              >
                <Pickaxe className="w-6 h-6" />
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
  onDropHotbarItem: (slotIdx: number, all?: boolean) => void;
  onDropBagItem: (bagIndex: number, all?: boolean) => void;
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
  onDropHotbarItem,
  onDropBagItem,
  onCraft,
  onOpenFurnace,
  onClose,
}: BagCraftingModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [group, setGroup] = useState<'basic' | 'tool' | 'build'>(modalMode === 'crafting' ? 'tool' : 'basic');
  const [creativeTab, setCreativeTab] = useState<'block' | 'gear'>('block');
  const [dropMode, setDropMode] = useState(false);
  useTvSpatialNav(ref, true, onClose);
  const activeSlot = hud.hotbar[hud.selectedSlot] ?? null;

  const recipes = CRAFT_RECIPES.filter((r) => r.group === group);

  const creativeGear: Array<{ id: AssetId; tier?: ToolTier; label: string }> = ITEM_LIST.map((i) => ({
    id: i.id,
    label: i.shortName,
  }));
  for (const tier of ['wood', 'stone', 'iron', 'gold', 'diamond'] as ToolTier[]) {
    for (const t of TOOL_LIST) {
      creativeGear.push({ id: t.id, tier, label: getSlotDisplayName({ id: t.id, tier, count: 1 }) });
    }
  }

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
              <span className="text-xs font-bold text-[#e6decb] truncate">
                {dropMode
                  ? 'Chạm đồ trong túi để vứt 1'
                  : `Chọn để gắn vào ô ${hud.selectedSlot + 1}`}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {hud.mode === 'creative' ? (
                  <>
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
                  </>
                ) : (
                  <button
                    type="button"
                    data-testid="bag-drop-mode-btn"
                    aria-pressed={dropMode}
                    onClick={() => setDropMode((v) => !v)}
                    className={`h-7 px-2 rounded-sm text-[11px] font-bold flex items-center gap-1 ${
                      dropMode ? 'mc-btn-amber' : 'mc-btn'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{dropMode ? 'Đang vứt' : 'Vứt'}</span>
                  </button>
                )}
              </div>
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
                hud.bag.map((slot, idx) => {
                  const dur = getDurabilityBar(slot);
                  return (
                    <button
                      key={`${slot.id}_${idx}`}
                      type="button"
                      title={dropMode ? `Vứt 1 ${getSlotDisplayName(slot)}` : getSlotDisplayName(slot)}
                      aria-label={dropMode ? `Vứt ${getSlotDisplayName(slot)}` : `Trang bị ${getSlotDisplayName(slot)}`}
                      onClick={() => (dropMode ? onDropBagItem(idx, false) : onEquipBagItem(idx))}
                      className={`mc-slot relative aspect-square rounded-sm flex items-center justify-center overflow-hidden ${
                        dropMode ? 'border-[#e05248]/70 hover:border-[#ff7266]' : 'hover:border-[#f4c14b]'
                      }`}
                    >
                      <AssetIcon id={slot.id} toolTier={slot.tier} className="w-7 h-7" />
                      {slot.count > 1 && (
                        <span className="absolute bottom-0 right-0.5 font-mono text-[10px] font-bold text-[#faf7ef] hud-text-shadow">
                          {slot.count}
                        </span>
                      )}
                      {dur && (
                        <div className="absolute left-0.5 right-0.5 bottom-0.5 h-[3px] rounded-full bg-[#121614]/88 overflow-hidden pointer-events-none">
                          <div className={`h-full rounded-full ${dur.widthClass} ${dur.colorClass}`} />
                        </div>
                      )}
                    </button>
                  );
                })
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

            {/* Drop Active Hotbar Item Controls */}
            <div className="mt-2 rounded-sm bg-[#1c221d] border border-[#3b433a] px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {activeSlot ? (
                  <>
                    <AssetIcon id={activeSlot.id} toolTier={activeSlot.tier} className="w-6 h-6 shrink-0" />
                    <span className="text-xs font-bold text-[#faf5e6] truncate">
                      {getSlotDisplayName(activeSlot)}
                      {activeSlot.count > 1 ? ` ×${activeSlot.count}` : ''}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-[#9f9887]">Ô {hud.selectedSlot + 1} đang trống</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="bag-drop-one-btn"
                  disabled={!activeSlot}
                  onClick={() => onDropHotbarItem(hud.selectedSlot, false)}
                  className="mc-btn h-7 px-2 rounded-sm text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Vứt 1</span>
                </button>
                <button
                  type="button"
                  data-testid="bag-drop-all-btn"
                  disabled={!activeSlot}
                  onClick={() => onDropHotbarItem(hud.selectedSlot, true)}
                  className="mc-btn h-7 px-2 rounded-sm text-[11px] font-bold text-[#ff9d94] disabled:opacity-40"
                >
                  Vứt hết
                </button>
              </div>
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
        <div className="rounded-md bg-[#1f3b22] border border-[#5ad64c]/45 px-3 py-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#c9f7bf]">
          <Check className="w-4 h-4 text-[#6be35d] shrink-0" />
          <span>Giữ nguyên toàn bộ đồ trong túi</span>
        </div>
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

interface ChestLootModalProps {
  chest: ActiveChestModalState;
  hud?: HudSnapshot | null;
  onDeposit?: (source: 'hotbar' | 'bag', index: number, all?: boolean) => void;
  onWithdraw?: (chestIndex: number, all?: boolean) => void;
  onSwitchToStorage?: () => void;
  onClose: () => void;
}

export function ChestLootModal({
  chest,
  hud,
  onDeposit,
  onWithdraw,
  onSwitchToStorage,
  onClose,
}: ChestLootModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  useTvSpatialNav(ref, true, onClose);

  if (chest.isStorage && hud) {
    const stored = chest.storageItems ?? [];
    const playerEntries: Array<{ source: 'hotbar' | 'bag'; index: number; slot: InventorySlot }> = [];
    for (let i = 0; i < hud.hotbar.length; i++) {
      const s = hud.hotbar[i];
      if (s) playerEntries.push({ source: 'hotbar', index: i, slot: s });
    }
    for (let i = 0; i < hud.bag.length; i++) {
      const s = hud.bag[i];
      if (s) playerEntries.push({ source: 'bag', index: i, slot: s });
    }

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center safe-pad bg-[#081016]/68">
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby="chest-storage-heading"
          data-testid="chest-storage-modal"
          className="mc-panel rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border-[#d9a441]/70"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#f2e8d2]/14">
            <div className="flex items-center gap-2 min-w-0">
              <PackageOpen className="w-5 h-5 text-[#f7c948] shrink-0" />
              <h2 id="chest-storage-heading" className="font-display text-base sm:text-lg font-bold text-[#faf5e6] truncate">
                {chest.isPlayerChest ? 'Rương Cất Đồ' : 'Rương Công Trình (Kho)'}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Đóng rương"
              onClick={onClose}
              className="mc-btn w-8 h-8 rounded-md flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 min-h-0 flex-1 overflow-hidden">
            {/* Left: Chest storage */}
            <div className="flex flex-col min-h-0 bg-[#141915] border border-[#3e463d] rounded-md p-2.5">
              <div className="text-xs font-bold text-[#f7c948] mb-2">
                Trong rương ({stored.length})
              </div>
              <div className="terra-scroll flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
                {stored.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#a8a08e]">
                    Rương đang trống. Chọn vật phẩm bên phải để cất vào.
                  </div>
                ) : (
                  stored.map((item, idx) => (
                    <div
                      key={`${item.id}_${idx}`}
                      className="rounded-sm bg-[#1c221d] border border-[#3b433a] px-2 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AssetIcon id={item.id} toolTier={item.tier} className="w-7 h-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#faf5e6] truncate">
                            {getSlotDisplayName(item)}
                          </div>
                          <div className="font-mono text-[11px] font-bold text-[#f7c948] tabular-nums">
                            ×{item.count}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onWithdraw?.(idx, false)}
                          className="mc-btn-primary h-7 px-2 rounded-sm text-[11px] font-bold"
                        >
                          Lấy 1
                        </button>
                        {item.count > 1 && (
                          <button
                            type="button"
                            onClick={() => onWithdraw?.(idx, true)}
                            className="mc-btn h-7 px-2 rounded-sm text-[11px] font-bold"
                          >
                            Hết
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Player inventory */}
            <div className="flex flex-col min-h-0 bg-[#141915] border border-[#3e463d] rounded-md p-2.5">
              <div className="text-xs font-bold text-[#e6decb] mb-2">
                Túi đồ &amp; thanh nhanh ({playerEntries.length})
              </div>
              <div className="terra-scroll flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
                {playerEntries.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#a8a08e]">
                    Túi đồ đang trống.
                  </div>
                ) : (
                  playerEntries.map((entry) => (
                    <div
                      key={`${entry.source}_${entry.index}_${entry.slot.id}`}
                      className="rounded-sm bg-[#1c221d] border border-[#3b433a] px-2 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AssetIcon id={entry.slot.id} toolTier={entry.slot.tier} className="w-7 h-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#faf5e6] truncate">
                            {getSlotDisplayName(entry.slot)}
                          </div>
                          <div className="font-mono text-[11px] text-[#c4bca8] tabular-nums">
                            ×{entry.slot.count} · {entry.source === 'hotbar' ? `Ô ${entry.index + 1}` : 'Túi'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDeposit?.(entry.source, entry.index, false)}
                          className="mc-btn-amber h-7 px-2 rounded-sm text-[11px] font-bold"
                        >
                          Cất 1
                        </button>
                        {entry.slot.count > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeposit?.(entry.source, entry.index, true)}
                            className="mc-btn h-7 px-2 rounded-sm text-[11px] font-bold"
                          >
                            Hết
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end px-4 py-2.5 border-t border-[#f2e8d2]/14 bg-[#141915]">
            <button
              type="button"
              data-tv-autofocus="true"
              onClick={onClose}
              className="mc-btn-primary h-9 px-5 rounded-md font-bold text-sm"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center safe-pad bg-[#081016]/68">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chest-loot-heading"
        data-testid="chest-loot-modal"
        className="mc-panel rounded-lg w-full max-w-sm p-4 flex flex-col gap-3 border-[#d9a441]/70"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#f2e8d2]/14">
          <div className="flex items-center gap-2 min-w-0">
            <PackageOpen className="w-5 h-5 text-[#f7c948] shrink-0" />
            <h2 id="chest-loot-heading" className="font-display text-lg font-bold text-[#faf5e6] truncate">
              Rương Kho Báu
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng rương"
            onClick={onClose}
            className="mc-btn w-8 h-8 rounded-md flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-md bg-[#1f3b22] border border-[#5ad64c]/45 px-3 py-1.5 flex items-center gap-2 text-xs font-semibold text-[#c9f7bf]">
          <Check className="w-4 h-4 text-[#6be35d] shrink-0" />
          <span>{chest.autoCollected ? 'Đã tự động thu vào túi đồ' : 'Vật phẩm trong rương'}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {chest.items.map((item, idx) => (
            <div
              key={`${item.id}_${idx}`}
              className="mc-slot rounded-md px-2.5 py-2 flex items-center gap-2.5"
            >
              <AssetIcon id={item.id} className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#faf5e6] truncate">
                  {ASSET_MAP[item.id]?.shortName ?? item.id}
                </div>
                <div className="font-mono text-xs font-bold text-[#f7c948] tabular-nums">
                  ×{item.count}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mt-1">
          {onSwitchToStorage && (
            <button
              type="button"
              onClick={onSwitchToStorage}
              className="mc-btn h-10 px-3 rounded-md font-bold text-xs flex-1"
            >
              Cất đồ vào rương
            </button>
          )}
          <button
            type="button"
            data-tv-autofocus="true"
            onClick={onClose}
            className="mc-btn-primary h-10 px-4 rounded-md font-bold text-sm flex-1"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

