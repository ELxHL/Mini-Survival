import { Plus } from 'lucide-react';
import { EnergyBoltIcon, FrostGemIcon, GoldCoinIcon } from '../icons/WinterIcons';
import type { PlayerResources } from '../types';

interface ResourceStripProps {
  resources: PlayerResources;
  onAddResource: (kind: 'gold' | 'gems' | 'energy') => void;
}

/**
 * Clean 3-currency winter HUD resource strip (Vàng, Kim cương, Năng lượng)
 * replacing the overcrowded multi-currency clutter from legacy TD lobbies.
 */
export function ResourceStrip({ resources, onAddResource }: ResourceStripProps) {
  const items: {
    id: 'gold' | 'gems' | 'energy';
    label: string;
    value: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'gold',
      label: 'Vàng',
      value: resources.gold.toLocaleString('vi-VN'),
      icon: <GoldCoinIcon className="h-6 w-6 shrink-0" />,
    },
    {
      id: 'gems',
      label: 'Kim cương',
      value: resources.gems.toLocaleString('vi-VN'),
      icon: <FrostGemIcon className="h-6 w-6 shrink-0" />,
    },
    {
      id: 'energy',
      label: 'Năng lượng',
      value: `${resources.energy}/${resources.maxEnergy}`,
      icon: <EnergyBoltIcon className="h-6 w-6 shrink-0" />,
    },
  ];

  return (
    <div
      role="group"
      aria-label="Tài nguyên người chơi"
      className="flex flex-wrap items-center justify-end gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          title={item.label}
          className="relative flex h-10 items-center gap-1.5 rounded-xl border-[2.5px] border-[#152236] bg-[#162943]/92 pl-1.5 pr-1 shadow-[0_3px_0_#0f1b2d,0_6px_14px_rgba(15,27,45,0.28)]"
        >
          {item.icon}
          <span className="min-w-[44px] text-right font-mono text-xs font-bold tracking-tight text-white tabular-nums sm:text-[13px]">
            {item.value}
          </span>
          <button
            type="button"
            aria-label={`Thêm ${item.label}`}
            onClick={() => onAddResource(item.id)}
            className="ml-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#152236] bg-gradient-to-b from-emerald-400 to-emerald-600 text-white transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <Plus className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
