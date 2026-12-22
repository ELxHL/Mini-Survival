import type { ReactNode } from 'react';
import { GAME_ASSETS } from '../game/assetManifest';

export type AiPlateVariant = 'navy' | 'green' | 'red';

const PLATE_SRC: Record<AiPlateVariant, string> = {
  navy: GAME_ASSETS.ui.plateNavy,
  green: GAME_ASSETS.ui.plateGreen,
  red: GAME_ASSETS.ui.plateRed,
};

interface AiPlateProps {
  variant?: AiPlateVariant;
  className?: string;
  children: ReactNode;
}

/**
 * Non-interactive AI-rendered glossy 3D pill/banner plate.
 * Uses external WebP sprites instead of CSS gradients or Tailwind color-mix() backgrounds,
 * guaranteeing razor-sharp contrast across all iOS Safari versions.
 */
export function AiPlate({ variant = 'navy', className = '', children }: AiPlateProps) {
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center px-4 py-1.5 text-white ${className}`}
    >
      <img
        src={PLATE_SRC[variant]}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full select-none drop-shadow-[0_3px_6px_rgba(8,18,34,0.38)]"
        style={{ objectFit: 'fill' }}
      />
      <div className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">{children}</div>
    </div>
  );
}

interface AiPlateButtonProps {
  variant?: AiPlateVariant;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Interactive AI-rendered glossy 3D button using extracted WebP button plates.
 */
export function AiPlateButton({
  variant = 'navy',
  onClick,
  disabled = false,
  ariaLabel,
  className = '',
  children,
}: AiPlateButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`relative inline-flex shrink-0 cursor-pointer items-center justify-center px-4 py-1.5 font-extrabold text-white transition-transform duration-150 hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${className}`}
    >
      <img
        src={PLATE_SRC[variant]}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full select-none drop-shadow-[0_3px_6px_rgba(8,18,34,0.42)]"
        style={{ objectFit: 'fill' }}
      />
      <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">{children}</span>
    </button>
  );
}
