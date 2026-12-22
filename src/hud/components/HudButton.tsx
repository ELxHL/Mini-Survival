import type { HudAccentTheme, HudButtonMeta } from '../types';
import {
  SnowCapOverlay,
  StartShieldGraphic,
  WinterButtonIcon,
} from '../icons/WinterIcons';

interface HudButtonProps {
  meta: HudButtonMeta;
  onClick?: () => void;
  size?: 'normal' | 'compact';
  showLabel?: boolean;
}

const DOCK_BG_STYLES: Record<HudAccentTheme, string> = {
  gold: 'from-[#3f72ab] to-[#1b365d]',
  ice: 'from-[#3174a8] to-[#17385c]',
  amber: 'from-[#9a5e23] to-[#46270e]',
  crimson: 'from-[#983141] to-[#3f141e]',
  emerald: 'from-[#287f63] to-[#123d30]',
  violet: 'from-[#604899] to-[#281d47]',
  slate: 'from-[#49617f] to-[#1e2d40]',
};

/**
 * Single reusable modular winter HUD button. Renders identically on the live
 * lobby screen AND isolated inside the separated Button Kit inspector.
 */
export function HudButton({
  meta,
  onClick,
  size = 'normal',
  showLabel = true,
}: HudButtonProps) {
  if (meta.variant === 'shield') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={meta.label}
        data-hud-button={meta.id}
        className="group relative flex cursor-pointer items-center justify-center transition-transform duration-150 hover:-translate-y-1 hover:scale-[1.03] active:translate-y-0.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
      >
        <StartShieldGraphic
          label={meta.label}
          className={size === 'compact' ? 'h-[118px] w-[144px]' : 'h-[146px] w-[178px] sm:h-[164px] sm:w-[200px]'}
        />
      </button>
    );
  }

  if (meta.variant === 'utility') {
    const dim = size === 'compact' ? 'h-12 w-12 rounded-xl' : 'h-11 w-11 rounded-xl';
    return (
      <button
        type="button"
        onClick={onClick}
        title={meta.label}
        aria-label={meta.label}
        data-hud-button={meta.id}
        className={`group relative flex cursor-pointer items-center justify-center border-[2.5px] border-[#152236] bg-gradient-to-b ${DOCK_BG_STYLES[meta.accent]} ${dim} shadow-[0_3px_0_#0f1b2d,0_6px_14px_rgba(15,27,45,0.3)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2px] rounded-[9px] border border-sky-200/40"
        />
        <WinterButtonIcon
          id={meta.id}
          className={size === 'compact' ? 'h-8 w-8' : 'h-7 w-7'}
        />
        {meta.badgeCount ? (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-[#152236] bg-red-600 px-1 font-mono text-[10px] font-extrabold leading-none text-white tabular-nums">
            {meta.badgeCount}
          </span>
        ) : null}
      </button>
    );
  }

  // Classic tactile circular winter medallion button (Bottom dock & left optional slot)
  const circleDim =
    size === 'compact'
      ? 'h-16 w-16'
      : 'h-[56px] w-[56px] sm:h-[72px] sm:w-[72px]';
  const iconDim =
    size === 'compact' ? 'h-10 w-10' : 'h-8 w-8 sm:h-11 sm:w-11';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={meta.label}
      data-hud-button={meta.id}
      className={`group relative flex cursor-pointer flex-col items-center ${
        size === 'compact' ? 'gap-2' : 'gap-1.5'
      } transition-transform duration-150 hover:-translate-y-1 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300`}
    >
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-full border-[3px] border-[#152236] bg-gradient-to-b ${DOCK_BG_STYLES[meta.accent]} ${circleDim} shadow-[0_4px_0_#0f1b2d,0_8px_16px_rgba(15,27,45,0.34)]`}
      >
        {/* Inner crisp ice ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-full border border-sky-100/55"
        />

        <WinterButtonIcon id={meta.id} className={iconDim} />

        {/* Tasteful snow tuft crowning top of medallion */}
        {meta.hasSnowCap ? (
          <SnowCapOverlay className="pointer-events-none absolute -top-2.5 left-1/2 w-[82%] -translate-x-1/2" />
        ) : null}

        {/* Numeric notification count */}
        {meta.badgeCount ? (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-[#152236] bg-red-600 px-1 font-mono text-[10px] font-extrabold leading-none text-white tabular-nums shadow-xs">
            {meta.badgeCount}
          </span>
        ) : null}
      </div>

      {showLabel ? (
        <span className="hud-outline-text whitespace-nowrap text-[11px] font-extrabold tracking-tight text-white sm:text-[13px]">
          {meta.label}
        </span>
      ) : null}
    </button>
  );
}
