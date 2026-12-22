import type { PlayerResources } from '../types';

interface ProfileBarProps {
  resources: PlayerResources;
  onClick: () => void;
}

/**
 * Standalone reusable top-left Player Profile card with frost-slate framing,
 * crisp Level crest, player name, and tabular EXP progress bar.
 */
export function ProfileBar({ resources, onClick }: ProfileBarProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex items-center gap-3 rounded-xl border-[2.5px] border-[#152236] bg-[#162943]/92 px-3 py-2 text-left text-white shadow-[0_4px_0_#0f1b2d,0_8px_20px_rgba(15,27,45,0.35)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
    >
      {/* Subtle inner frosty highlight rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] rounded-[9px] border border-sky-200/35"
      />

      {/* Level Shield Emblem */}
      <div className="relative flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-[#152236] bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-[#172438] shadow-inner">
        <span className="text-[9px] font-extrabold leading-none tracking-tight">Cấp</span>
        <span className="font-mono text-base font-extrabold leading-tight tabular-nums">
          {resources.level}
        </span>
      </div>

      {/* Player Name & EXP Track */}
      <div className="flex min-w-[118px] flex-col gap-1 pr-1 sm:min-w-[144px]">
        <span className="truncate text-sm font-bold leading-none text-white">
          {resources.playerName}
        </span>
        <div className="relative h-[18px] w-full overflow-hidden rounded-full border border-[#0f1b2d] bg-[#0b1525]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-600 to-cyan-500 transition-[width] duration-200"
            style={{ width: `${Math.min(100, Math.max(0, resources.expPct))}%` }}
          />
          <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-extrabold leading-none text-white tabular-nums drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)]">
            EXP {resources.expPct}%
          </span>
        </div>
      </div>
    </button>
  );
}
