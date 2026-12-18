import type { BlockId } from '../game/blocks';

/**
 * Custom hand-crafted isometric 3D block SVG icons matching each in-world block's
 * silhouette, lighting gradient, and material colors 1-to-1.
 */
export function BlockIcon({
  id,
  className = 'w-9 h-9',
}: {
  id: BlockId;
  className?: string;
}) {
  switch (id) {
    case 'grass':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          {/* Outer dark silhouette */}
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Left soil */}
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#7c5236" />
          {/* Right soil (shaded) */}
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#5e3c25" />
          {/* Left turf overhang */}
          <path
            d="M5.6 11.4 18 18.2v3.9c-1.4-.6-2.1 1-3.4.3-1.4-.7-1.9-2.2-3.2-1.5-1.4.7-2.2-1.1-3.4-.5-.9.5-1.6-.6-2.4-1Z"
            fill="#5ca342"
          />
          {/* Right turf overhang */}
          <path
            d="M30.4 11.4 18 18.2v3.9c1.3-.6 2.1.9 3.4.2 1.3-.7 2-2.1 3.3-1.4 1.3.7 2.1-1.1 3.3-.5.9.5 1.6-.6 2.4-1Z"
            fill="#437d31"
          />
          {/* Top lush grass face */}
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#7fc44e" />
          {/* Subtle top specular ridge */}
          <path
            d="M7.6 11.4 18 17 28.4 11.4"
            fill="none"
            stroke="#b5e383"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Tiny pebbles */}
          <circle cx="11.2" cy="24.2" r="1.2" fill="#9ca2a6" />
          <circle cx="24.5" cy="25.1" r="1.05" fill="#858b90" />
        </svg>
      );

    case 'dirt':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#7f5436" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#5d3b24" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#966543" />
          {/* Soil clods & embedded pebbles */}
          <ellipse cx="14.5" cy="10.2" rx="2.4" ry="1.2" fill="#6b442a" />
          <ellipse cx="22.2" cy="11.8" rx="1.9" ry="1" fill="#774d30" />
          <circle cx="10.4" cy="19.2" r="1.6" fill="#593822" />
          <circle cx="14.8" cy="25.6" r="1.35" fill="#a29e96" />
          <circle cx="9.2" cy="23.8" r="1.05" fill="#9b704e" />
          <circle cx="22.8" cy="21.5" r="1.5" fill="#472b19" />
          <circle cx="26.4" cy="24.2" r="1.15" fill="#8f8c85" />
          <circle cx="19.2" cy="8.2" r="1.05" fill="#b4aa9c" />
        </svg>
      );

    case 'stone':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#8d9399" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#6c737a" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#b1b7bc" />
          {/* Flush sculpted stone facets */}
          <path d="M7.2 14.5 14 18.2v4.6l-6.8-3.7Z" fill="#a1a7ac" />
          <path d="M21 21 28.2 17v5L21 26Z" fill="#7c838a" />
          <path d="M12.5 10.4 17.8 7.6l4.6 2.5-5.1 2.8Z" fill="#9ea4a9" />
        </svg>
      );

    case 'oak_log':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Left & right vertical bark faces */}
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#6e492d" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#52351f" />
          {/* Bold vertical bark fissures */}
          <path
            d="M8.8 14v12.2M12.2 16v12.2M15.4 17.6v12.2M21 17.4v12.2M24.4 15.6v12.2M27.6 13.8v12.2"
            stroke="#362010"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M10.4 14.8v11M13.8 16.8v10.5M22.7 16.4v10.8"
            stroke="#8a5f3d"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {/* Square top bark rim */}
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#5b3b23" />
          {/* Cut creamy oak heartwood & concentric growth rings */}
          <path d="M18 5.9 27.4 11.4 18 16.6 8.6 11.4Z" fill="#d9ad78" />
          <ellipse cx="18" cy="11.3" rx="5.4" ry="3.0" fill="none" stroke="#b37f4b" strokeWidth="1.15" />
          <ellipse cx="18" cy="11.3" rx="2.7" ry="1.5" fill="none" stroke="#966537" strokeWidth="1.1" />
          <circle cx="18" cy="11.3" r="0.95" fill="#6e4422" />
        </svg>
      );

    case 'oak_plank':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#c9935b" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#a5713f" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#dfb07c" />
          {/* Plank seam grooves */}
          <path
            d="M5.8 15.8 18 22.6 30.2 15.8M5.8 20.4 18 27.2 30.2 20.4M10 8.8l12.4 6.8M14 6.5l12.4 6.8"
            fill="none"
            stroke="#6a4424"
            strokeWidth="1.15"
          />
          {/* Corner nails */}
          <circle cx="8" cy="14" r="0.9" fill="#32373c" />
          <circle cx="15.8" cy="18.3" r="0.9" fill="#32373c" />
          <circle cx="28" cy="14" r="0.9" fill="#2a2e33" />
        </svg>
      );

    case 'gold_ore':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#4f5661" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#363b43" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#67707d" />
          {/* Protruding 24k gold nuggets */}
          <polygon points="10,16.5 14,17.5 14.5,21.5 10.8,22 8.8,19" fill="#f7c948" />
          <polygon points="10,16.5 14,17.5 12,19.4" fill="#fff0a8" />
          <polygon points="22.5,20 26.8,18.2 27.6,22.4 23.8,24.2" fill="#eab532" />
          <polygon points="16.5,8.5 21,9.5 19.6,13 15.2,12" fill="#f8d058" />
          <polygon points="16.5,8.5 21,9.5 18.2,10.8" fill="#fff3b8" />
        </svg>
      );

    case 'stone_brick':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#b4ada0" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#8f887b" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#cbc4b8" />
          {/* Running bond mortar joints */}
          <path
            d="M5.8 15.8 18 22.6 30.2 15.8M5.8 20.4 18 27.2 30.2 20.4M11.8 14.8v4.5M8.8 17.6v4.4M14.8 20.9v4.4M24.2 14.8v4.5M21.2 20.9v4.4M27.2 17.6v4.4"
            fill="none"
            stroke="#655f55"
            strokeWidth="1.15"
          />
        </svg>
      );

    case 'leaves':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Deep canopy shadow faces */}
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#2c632b" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#1e4a20" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#478e3b" />
          {/* Crisp layered leaf ovals on left face */}
          <ellipse cx="9.2" cy="16.8" rx="2.7" ry="1.6" transform="rotate(-24 9.2 16.8)" fill="#52a341" stroke="#1b421c" strokeWidth="0.6" />
          <ellipse cx="14.2" cy="20.4" rx="2.8" ry="1.7" transform="rotate(28 14.2 20.4)" fill="#438e37" stroke="#1b421c" strokeWidth="0.6" />
          <ellipse cx="9.8" cy="23.2" rx="2.8" ry="1.7" transform="rotate(18 9.8 23.2)" fill="#3b8231" stroke="#1b421c" strokeWidth="0.6" />
          <ellipse cx="14.8" cy="26.6" rx="2.6" ry="1.6" transform="rotate(-22 14.8 26.6)" fill="#59aa45" stroke="#1b421c" strokeWidth="0.6" />
          {/* Crisp layered leaf ovals on right face */}
          <ellipse cx="22.0" cy="20.2" rx="2.7" ry="1.6" transform="rotate(-28 22 20.2)" fill="#37772f" stroke="#143315" strokeWidth="0.6" />
          <ellipse cx="26.8" cy="16.8" rx="2.6" ry="1.6" transform="rotate(22 26.8 16.8)" fill="#428936" stroke="#143315" strokeWidth="0.6" />
          <ellipse cx="22.2" cy="26.4" rx="2.7" ry="1.6" transform="rotate(20 22.2 26.4)" fill="#2e6828" stroke="#143315" strokeWidth="0.6" />
          <ellipse cx="26.6" cy="22.8" rx="2.6" ry="1.6" transform="rotate(-18 26.6 22.8)" fill="#3b7e32" stroke="#143315" strokeWidth="0.6" />
          {/* Bright sunlit leaf ovals on top face */}
          <ellipse cx="18" cy="8.2" rx="3.1" ry="1.6" fill="#7ec252" stroke="#265423" strokeWidth="0.6" />
          <ellipse cx="13.2" cy="11.2" rx="3.0" ry="1.6" transform="rotate(-18 13.2 11.2)" fill="#6eb447" stroke="#265423" strokeWidth="0.6" />
          <ellipse cx="22.8" cy="11.2" rx="3.0" ry="1.6" transform="rotate(18 22.8 11.2)" fill="#67ac42" stroke="#265423" strokeWidth="0.6" />
          <ellipse cx="18" cy="14.2" rx="3.1" ry="1.6" fill="#89cc5a" stroke="#265423" strokeWidth="0.6" />
        </svg>
      );

    case 'glass':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z"
            fill="#141814"
            stroke="#141814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#7cc6de" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#5da7c2" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#b7e9f7" />
          {/* Warm inner lantern crystal */}
          <polygon points="18,13 22,18 18,23 14,18" fill="#ffd97d" opacity="0.92" />
          {/* Glossy diagonal sheen */}
          <path d="M8.5 16.5 14 21M12.5 8.5 22 13.6" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          {/* Forged bronze frame bars */}
          <path
            d="M18 4.2 30.4 11.4v13.5L18 31.8 5.6 24.9V11.4ZM5.6 11.4 18 18.2 30.4 11.4M18 18.2v13.6"
            fill="none"
            stroke="#4c4136"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

/**
 * Custom beveled emblem mark for the TerraBlock title lockup.
 */
export function TerraEmblem({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <path
        d="M28 4 49 16v24L28 52 7 40V16Z"
        fill="#161b18"
        stroke="#f5e6c4"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M11 18.2 28 27.6v19.2L11 37.4Z" fill="#7c5336" />
      <path d="M45 18.2 28 27.6v19.2l17-9.4Z" fill="#4f5661" />
      {/* Gold inlay on right basalt face */}
      <polygon points="34,31.5 39.5,29.5 40.5,35 35.5,37.2" fill="#f5c443" />
      <polygon points="34,31.5 39.5,29.5 37,33" fill="#fff0a8" />
      {/* Overhanging moss cap on left */}
      <path d="M11 18.2 28 27.6v6.2l-5.2-2.9-3.2 2.4-4.8-2.6-3.8 1.5Z" fill="#63a84a" />
      {/* Top sunlit grass */}
      <path d="M28 8.8 45 18.2 28 27.6 11 18.2Z" fill="#89c958" />
      <path
        d="M14.5 18.2 28 25.6 41.5 18.2"
        fill="none"
        stroke="#c8f09c"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}
