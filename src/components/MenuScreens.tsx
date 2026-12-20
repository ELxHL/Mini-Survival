import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowLeft,
  Boxes,
  Check,
  Code2,
  Compass,
  Dices,
  Map as MapIcon,
  Mountain,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BIOME_LABELS,
  DEFAULT_KEYBINDS,
  formatKeyLabel,
  KEYBIND_LIST,
  makeRandomSeedText,
  SIZE_LABELS,
  type DeviceMode,
  type FpsLimit,
  type GameSettings,
  type GraphicsQuality,
  type KeybindAction,
  type SavedWorldRecord,
  type TouchMode,
} from '../game/survivalState';
import type { BiomePreset, SurvivalMode, WorldSize } from '../game/worldGen';
import { TerraEmblem } from './BlockIcons';

/**
 * Spatial 2D D-pad / Arrow-key navigation for Smart TV remotes & keyboards.
 * Moves focus between visible interactive elements inside `containerRef`.
 */
export function useTvSpatialNav(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  onBack?: () => void,
): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    const root = containerRef.current;
    if (!root) return;

    // Auto-focus primary CTA for immediate TV remote readiness
    const autoTarget =
      root.querySelector<HTMLElement>('[data-tv-autofocus="true"]:not(:disabled)') ??
      root.querySelector<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled)');
    if (autoTarget && !root.contains(document.activeElement)) {
      try {
        autoTarget.focus({ preventScroll: true });
      } catch {
        autoTarget.focus();
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isText = target instanceof HTMLInputElement && target.type === 'text';
      const isRange = target instanceof HTMLInputElement && target.type === 'range';
      const kc = e.keyCode || 0;
      const isBack =
        e.code === 'Escape' ||
        e.key === 'Escape' ||
        e.key === 'GoBack' ||
        e.key === 'BrowserBack' ||
        kc === 461 ||
        kc === 10009 ||
        ((e.code === 'Backspace' || e.key === 'Backspace' || kc === 8) && !isText);

      if (isBack) {
        if (onBackRef.current) {
          e.preventDefault();
          onBackRef.current();
        }
        return;
      }

      let dir: [number, number] | null = null;
      if (e.code === 'ArrowUp' || e.key === 'ArrowUp' || e.key === 'Up' || kc === 38) dir = [0, -1];
      else if (e.code === 'ArrowDown' || e.key === 'ArrowDown' || e.key === 'Down' || kc === 40) dir = [0, 1];
      else if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.key === 'Left' || kc === 37) dir = [-1, 0];
      else if (e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.key === 'Right' || kc === 39) dir = [1, 0];
      if (!dir) return;
      if ((isText || isRange) && (dir[0] !== 0)) return;

      const list = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), [data-tv-focus="true"]',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (list.length === 0) return;

      e.preventDefault();
      const cur = document.activeElement instanceof HTMLElement && list.includes(document.activeElement)
        ? document.activeElement
        : null;
      if (!cur) {
        list[0].focus();
        return;
      }

      const cr = cur.getBoundingClientRect();
      const cx = cr.left + cr.width / 2;
      const cy = cr.top + cr.height / 2;
      const [dxD, dyD] = dir;

      let best: HTMLElement | null = null;
      let bestScore = Infinity;

      for (const el of list) {
        if (el === cur) continue;
        const r = el.getBoundingClientRect();
        const ex = r.left + r.width / 2;
        const ey = r.top + r.height / 2;
        const vx = ex - cx;
        const vy = ey - cy;
        const along = vx * dxD + vy * dyD;
        if (along <= 4) continue;
        const across = Math.abs(vx * dyD - vy * dxD);
        const score = along + across * 2.4;
        if (score < bestScore) {
          bestScore = score;
          best = el;
        }
      }

      if (best) {
        best.focus();
        best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [containerRef, active]);
}

interface MainMenuProps {
  hasSavedWorld: boolean;
  isTv?: boolean;
  onQuickPlay: () => void;
  onRandomWorld: () => void;
  onOpenWorlds: () => void;
  onOpenShowcase: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  hasSavedWorld,
  isTv = false,
  onQuickPlay,
  onRandomWorld,
  onOpenWorlds,
  onOpenShowcase,
  onOpenSettings,
}: MainMenuProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  useTvSpatialNav(ref, true);

  return (
    <div
      ref={ref}
      className="fixed inset-0 z-20 flex flex-col items-center justify-between safe-pad py-6 sm:py-12 pointer-events-none"
    >
      {/* Subtle edge vignette keeping the sunlit 3D panorama bright & unobstructed */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#0b151e]/34 via-transparent to-[#091219]/64 pointer-events-none" />

      {/* Title Wordmark */}
      <header className="flex flex-col items-center text-center gap-1.5 sm:gap-2 mt-1 sm:mt-4">
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <TerraEmblem className="w-10 h-10 sm:w-14 sm:h-14 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]" />
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-[#faf5e6] title-text-shadow leading-none">
            TERRABLOCK
          </h1>
        </div>
        <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#f6e4b8] hud-text-shadow">
          Sinh tồn 3D · 11 quần xã sinh vật · Map 3.000m ngẫu nhiên
        </p>
      </header>

      {/* Primary Minecraft-style stacked action buttons */}
      <nav
        aria-label="Menu chính"
        className="pointer-events-auto flex flex-col gap-2 sm:gap-3 w-[286px] sm:w-[360px] mb-1 sm:mb-4"
      >
        <button
          type="button"
          data-start="true"
          data-tv-autofocus="true"
          onClick={onQuickPlay}
          className="mc-btn-primary w-full h-11 sm:h-13 rounded-md font-display font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          <span>{hasSavedWorld ? 'Chơi tiếp' : 'Chơi ngay'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onRandomWorld}
            className="mc-btn-amber h-10 sm:h-11 rounded-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>Map ngẫu nhiên</span>
          </button>
          <button
            type="button"
            onClick={onOpenWorlds}
            className="mc-btn h-10 sm:h-11 rounded-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
          >
            <MapIcon className="w-4 h-4 shrink-0" />
            <span>Chọn / Tạo map</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenShowcase}
            className="mc-btn h-10 sm:h-11 rounded-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
          >
            <Boxes className="w-4 h-4 shrink-0" />
            <span>Thư viện 3D</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="mc-btn h-10 sm:h-11 rounded-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Cài đặt</span>
          </button>
        </div>
        {isTv && (
          <a
            href="./terrablock-tv.html"
            className="mc-btn w-full h-10 rounded-md font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap text-[#f4c14b]"
          >
            <span>Chơi bản TV siêu nhẹ (mượt nhất)</span>
          </a>
        )}
      </nav>
    </div>
  );
}

interface WorldsScreenProps {
  worlds: SavedWorldRecord[];
  onPlayWorld: (world: SavedWorldRecord) => void;
  onCreateNew: () => void;
  onDeleteWorld: (id: string) => void;
  onBack: () => void;
}

export function WorldsScreen({
  worlds,
  onPlayWorld,
  onCreateNew,
  onDeleteWorld,
  onBack,
}: WorldsScreenProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  useTvSpatialNav(ref, true, onBack);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad bg-[#081016]/62">
      <section
        ref={ref}
        aria-labelledby="worlds-heading"
        className="mc-panel rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#f2e8d2]/14">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại menu chính"
              className="mc-btn w-9 h-9 rounded-md flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2
              id="worlds-heading"
              className="font-display text-lg sm:text-xl font-bold text-[#faf5e6] truncate"
            >
              Thế giới của bạn
            </h2>
          </div>

          <button
            type="button"
            data-tv-autofocus={worlds.length === 0 ? 'true' : undefined}
            onClick={onCreateNew}
            className="mc-btn-primary h-9 px-3 sm:px-4 rounded-md font-semibold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo map mới</span>
          </button>
        </div>

        <div className="terra-scroll flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2.5">
          {worlds.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center gap-3">
              <Compass className="w-9 h-9 text-[#c9bfa8]" />
              <p className="text-sm text-[#ddd4bf]">
                Chưa có bản đồ nào được lưu. Tạo thế giới mới để bắt đầu khám phá hang động và quặng quý.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mc-btn-amber h-10 px-5 rounded-md font-bold text-sm"
              >
                Tạo thế giới đầu tiên
              </button>
            </div>
          ) : (
            worlds.map((w, idx) => (
              <div
                key={w.id}
                className="rounded-md bg-[#1a201b] border border-[#4d564b] px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#faf5e6] truncate">
                      {w.name}
                    </h3>
                    <span className="text-[11px] font-semibold text-[#f4c14b] shrink-0">
                      {w.mode === 'creative' ? 'Sáng tạo' : 'Sinh tồn'}
                    </span>
                  </div>
                  <p className="text-xs text-[#bfb7a4] mt-0.5 truncate">
                    {BIOME_LABELS[w.biome].name} · {w.size === 'medium' ? '3.000m' : '1.500m'} · Ngày{' '}
                    {w.dayCount} · Seed {w.seedText}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteId === w.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteWorld(w.id);
                          setConfirmDeleteId(null);
                        }}
                        className="mc-btn-danger h-9 px-2.5 rounded-md text-xs font-semibold whitespace-nowrap"
                      >
                        Xác nhận xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="mc-btn h-9 px-2.5 rounded-md text-xs font-medium whitespace-nowrap"
                      >
                        Hủy
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-tv-autofocus={idx === 0 ? 'true' : undefined}
                        onClick={() => onPlayWorld(w)}
                        className="mc-btn-primary h-9 px-3.5 rounded-md text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Chơi</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa ${w.name}`}
                        onClick={() => setConfirmDeleteId(w.id)}
                        className="mc-btn w-9 h-9 rounded-md flex items-center justify-center text-[#e59a92]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

interface CreateWorldScreenProps {
  defaultIndex: number;
  onCreate: (params: {
    name: string;
    seedText: string;
    mode: SurvivalMode;
    biome: BiomePreset;
    size: WorldSize;
    caves: boolean;
    structures: boolean;
  }) => void;
  onBack: () => void;
}

export function CreateWorldScreen({
  defaultIndex,
  onCreate,
  onBack,
}: CreateWorldScreenProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState(`Thế Giới ${defaultIndex}`);
  const [seedText, setSeedText] = useState(() => makeRandomSeedText());
  const [mode, setMode] = useState<SurvivalMode>('survival');
  const [biome, setBiome] = useState<BiomePreset>('random');
  const [size, setSize] = useState<WorldSize>('medium');
  const [caves, setCaves] = useState(true);
  const [structures, setStructures] = useState(true);
  const [error, setError] = useState('');

  useTvSpatialNav(ref, true, onBack);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên thế giới.');
      return;
    }
    setError('');
    onCreate({ name, seedText, mode, biome, size, caves, structures });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad bg-[#081016]/62">
      <div
        ref={ref}
        className="mc-panel rounded-lg w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:py-3 border-b border-[#f2e8d2]/14">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại"
              className="mc-btn w-9 h-9 rounded-md flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#faf5e6]">
              Tạo thế giới mới
            </h2>
          </div>
          <Mountain className="w-5 h-5 text-[#7ec966]" aria-hidden="true" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="terra-scroll flex-1 overflow-y-auto p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            {/* Left column */}
            <div className="flex flex-col gap-3">
              <div>
                <label htmlFor="world-name-input" className="block text-xs font-semibold text-[#e6decb] mb-1">
                  Tên thế giới
                </label>
                <input
                  id="world-name-input"
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Ví dụ: Hang Rồng"
                  className="w-full h-9 sm:h-10 px-3 rounded-md bg-[#121613] border-2 border-[#4d564b] text-sm text-[#faf5e6] placeholder:text-[#7f877d]"
                />
                {error && <p role="alert" className="text-xs text-[#f08074] mt-1">{error}</p>}
              </div>

              <div>
                <label htmlFor="world-seed-input" className="block text-xs font-semibold text-[#e6decb] mb-1">
                  Seed bản đồ
                </label>
                <div className="flex gap-2">
                  <input
                    id="world-seed-input"
                    type="text"
                    maxLength={20}
                    value={seedText}
                    onChange={(e) => setSeedText(e.target.value)}
                    placeholder="Số hoặc chữ bất kỳ"
                    className="flex-1 min-w-0 h-9 sm:h-10 px-3 rounded-md bg-[#121613] border-2 border-[#4d564b] text-sm font-mono text-[#faf5e6]"
                  />
                  <button
                    type="button"
                    aria-label="Tạo seed ngẫu nhiên"
                    onClick={() => setSeedText(makeRandomSeedText())}
                    className="mc-btn w-9 h-9 sm:w-10 sm:h-10 rounded-md flex items-center justify-center shrink-0"
                  >
                    <Dices className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#e6decb] mb-1">Chế độ chơi</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['survival', 'creative'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                      className={`h-9 sm:h-10 rounded-md text-xs sm:text-sm font-bold whitespace-nowrap ${
                        mode === m ? 'mc-btn-amber' : 'mc-btn'
                      }`}
                    >
                      {m === 'survival' ? 'Sinh tồn' : 'Sáng tạo'}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#b4ac99] mt-1">
                  {mode === 'survival'
                    ? 'Bắt đầu tay trắng tự cày, chết không mất đồ, sáng 5 phút / tối 5 phút.'
                    : 'Đủ mọi khối không giới hạn, đào nhanh & bay tự do.'}
                </p>
              </div>
            </div>

            {/* Right column */}
            <div className="flex flex-col gap-3">
              <div>
                <span className="block text-xs font-semibold text-[#e6decb] mb-1">Quần xã bắt đầu</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      'random',
                      'plains',
                      'forest',
                      'birch_forest',
                      'swamp',
                      'jungle',
                      'taiga',
                      'basalt_highlands',
                      'desert',
                      'mountains',
                      'tundra',
                      'highlands',
                    ] as const
                  ).map((b) => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={biome === b}
                      onClick={() => setBiome(b)}
                      className={`px-2 py-1 rounded-md text-left flex items-center justify-between gap-1 ${
                        biome === b ? 'mc-btn-amber' : 'mc-btn'
                      }`}
                    >
                      <span className="text-[11px] font-bold truncate">{BIOME_LABELS[b].name}</span>
                      {biome === b && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#e6decb] mb-1">Kích thước map</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['small', 'medium'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      aria-pressed={size === sz}
                      onClick={() => setSize(sz)}
                      className={`px-2 py-1.5 rounded-md text-left ${
                        size === sz ? 'mc-btn-amber' : 'mc-btn'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">{SIZE_LABELS[sz].name}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={caves}
                  onClick={() => setCaves((v) => !v)}
                  className={`h-9 px-2.5 rounded-md text-xs font-bold flex items-center justify-between ${
                    caves ? 'mc-btn-primary' : 'mc-btn'
                  }`}
                >
                  <span>Hang &amp; Quặng</span>
                  <span>{caves ? 'Bật' : 'Tắt'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={structures}
                  onClick={() => setStructures((v) => !v)}
                  className={`h-9 px-2.5 rounded-md text-xs font-bold flex items-center justify-between ${
                    structures ? 'mc-btn-primary' : 'mc-btn'
                  }`}
                >
                  <span>Công trình</span>
                  <span>{structures ? 'Bật' : 'Tắt'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-4 py-2.5 sm:py-3 border-t border-[#f2e8d2]/14 bg-[#141915]">
            <button
              type="button"
              onClick={onBack}
              className="mc-btn h-10 px-4 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              Hủy
            </button>
            <button
              type="submit"
              data-tv-autofocus="true"
              className="mc-btn-primary h-10 px-5 rounded-md font-display text-sm sm:text-base font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Tạo &amp; Chơi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenHtml: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onChange,
  onOpenHtml,
  onClose,
}: SettingsModalProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [listeningAction, setListeningAction] = useState<KeybindAction | null>(null);
  useTvSpatialNav(ref, !listeningAction, onClose);

  const set = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  useEffect(() => {
    if (!listeningAction) return;
    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const code = e.code || e.key;
      if (!code || code === 'Escape') {
        setListeningAction(null);
        return;
      }
      const nextBinds = { ...settings.keybinds };
      const prevCode = nextBinds[listeningAction];
      for (const item of KEYBIND_LIST) {
        if (item.action !== listeningAction && nextBinds[item.action] === code) {
          nextBinds[item.action] = prevCode;
        }
      }
      nextBinds[listeningAction] = code;
      onChange({ ...settings, keybinds: nextBinds });
      setListeningAction(null);
    };
    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [listeningAction, onChange, settings]);

  const applyDeviceMode = (mode: DeviceMode) => {
    if (mode === 'mobile') {
      onChange({ ...settings, deviceMode: mode, touchMode: 'on', tvDpad: false, tvScale: false });
    } else if (mode === 'tv') {
      onChange({ ...settings, deviceMode: mode, touchMode: 'off', tvDpad: true, tvScale: true });
    } else if (mode === 'pc') {
      onChange({ ...settings, deviceMode: mode, touchMode: 'off', tvDpad: false, tvScale: false });
    } else {
      onChange({ ...settings, deviceMode: mode, touchMode: 'auto' });
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center safe-pad bg-[#081016]/68">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-heading"
        data-testid="settings-modal"
        className="mc-panel rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#f2e8d2]/14">
          <h2 id="settings-heading" className="font-display text-lg font-bold text-[#faf5e6]">
            Cài đặt
          </h2>
          <button
            type="button"
            aria-label="Đóng cài đặt"
            onClick={onClose}
            className="mc-btn w-9 h-9 rounded-md flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="terra-scroll flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          {/* Device Mode Preset */}
          <div className="sm:col-span-2">
            <span className="block text-xs font-semibold text-[#d9d0bc] mb-1">Chế độ thiết bị</span>
            <div className="grid grid-cols-4 gap-1.5" data-testid="device-mode-group">
              {([
                ['auto', 'Tự động'],
                ['mobile', 'Điện thoại'],
                ['tv', 'Tivi'],
                ['pc', 'PC'],
              ] as Array<[DeviceMode, string]>).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={settings.deviceMode === val}
                  onClick={() => applyDeviceMode(val)}
                  className={`h-9 px-2 rounded-md text-xs font-bold ${
                    settings.deviceMode === val ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* FPS Limit */}
          <div>
            <span className="block text-xs font-semibold text-[#d9d0bc] mb-1">Giới hạn FPS</span>
            <div className="grid grid-cols-3 gap-1.5" data-testid="fps-limit-group">
              {([60, 90, 120] as FpsLimit[]).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  aria-pressed={settings.fpsLimit === fps}
                  onClick={() => set('fpsLimit', fps)}
                  className={`h-9 px-2 rounded-md text-xs font-bold tabular-nums ${
                    settings.fpsLimit === fps ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div>
            <span className="block text-xs font-semibold text-[#d9d0bc] mb-1">Đồ hoạ</span>
            <div className="grid grid-cols-2 gap-1.5">
              {([
                ['low', 'Tiêu chuẩn'],
                ['high', 'Cao (Bóng đổ)'],
              ] as Array<[GraphicsQuality, string]>).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => set('graphics', val)}
                  className={`h-9 px-2 rounded-md text-xs font-bold ${
                    settings.graphics === val ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Chunk Load Distance (1 - 10) */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="chunk-slider" className="text-xs font-semibold text-[#d9d0bc]">
                Khoảng cách tải chunk (giữ nguyên đồ hoạ)
              </label>
              <span
                data-testid="chunk-distance-value"
                className="text-xs font-mono text-[#f4c14b] tabular-nums"
              >
                {settings.chunkDistance} chunk ({settings.chunkDistance * 16}m)
              </span>
            </div>
            <input
              id="chunk-slider"
              type="range"
              min={1}
              max={10}
              step={1}
              value={settings.chunkDistance}
              onChange={(e) => set('chunkDistance', Number(e.target.value))}
              className="terra-slider w-full"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#d9d0bc] mb-1">Nút cảm ứng</span>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['auto', 'Tự động'],
                ['on', 'Bật'],
                ['off', 'Tắt'],
              ] as Array<[TouchMode, string]>).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => set('touchMode', val)}
                  className={`h-9 px-1.5 rounded-md text-xs font-bold ${
                    settings.touchMode === val ? 'mc-btn-amber' : 'mc-btn'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="sens-slider" className="text-xs font-semibold text-[#d9d0bc]">
                Độ nhạy xoay góc nhìn
              </label>
              <span className="text-xs font-mono text-[#f4c14b] tabular-nums">
                {settings.sensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              id="sens-slider"
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.sensitivity}
              onChange={(e) => set('sensitivity', Number(e.target.value))}
              className="terra-slider w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => set('autoJump', !settings.autoJump)}
            className="mc-btn h-9 px-3 rounded-md text-xs font-bold flex items-center justify-between"
          >
            <span>Tự bước lên khối</span>
            <span className="text-[#f4c14b]">{settings.autoJump ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => set('dayCycle', !settings.dayCycle)}
            className="mc-btn h-9 px-3 rounded-md text-xs font-bold flex items-center justify-between"
          >
            <span>Chu kỳ ngày đêm</span>
            <span className="text-[#f4c14b]">{settings.dayCycle ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => set('tvScale', !settings.tvScale)}
            className="mc-btn h-9 px-3 rounded-md text-xs font-bold flex items-center justify-between"
          >
            <span>Phóng to chữ TV</span>
            <span className="text-[#f4c14b]">{settings.tvScale ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => set('muted', !settings.muted)}
            className="mc-btn h-9 px-3 rounded-md text-xs font-bold flex items-center justify-between"
          >
            <span className="flex items-center gap-1.5">
              {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              Âm thanh
            </span>
            <span className="text-[#f4c14b]">{settings.muted ? 'Tắt' : 'Bật'}</span>
          </button>

          <button
            type="button"
            aria-pressed={settings.showFps}
            onClick={() => set('showFps', !settings.showFps)}
            className="sm:col-span-2 mc-btn h-9 px-3 rounded-md text-xs font-bold flex items-center justify-between"
          >
            <span>Hiện bảng FPS trên màn hình</span>
            <span className="text-[#f4c14b]">{settings.showFps ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            aria-pressed={settings.tvDpad}
            onClick={() => set('tvDpad', !settings.tvDpad)}
            className={`sm:col-span-2 h-10 px-3 rounded-md text-xs font-bold flex items-center justify-between ${
              settings.tvDpad ? 'mc-btn-amber' : 'mc-btn'
            }`}
          >
            <span>Nút di chuyển TV (4 nút Tiến / Lùi / Trái / Phải)</span>
            <span className={settings.tvDpad ? 'text-[#171a13]' : 'text-[#f4c14b]'}>
              {settings.tvDpad ? 'Bật' : 'Tắt'}
            </span>
          </button>

          {/* Customizable Keyboard Bindings (A-Z, 0-9, Space, Shift, Arrows...) */}
          <div className="sm:col-span-2 rounded-md bg-[#131814] border border-[#3e463d] p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <span className="text-xs font-bold text-[#faf5e6]">Chỉnh nút bàn phím</span>
                <span className="block text-[11px] text-[#afa794]">
                  Bấm vào nút cần đổi rồi nhấn phím bất kỳ (A–Z, 0–9, Space, Shift, mũi tên…). Esc để hủy.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setListeningAction(null);
                  set('keybinds', { ...DEFAULT_KEYBINDS });
                }}
                className="mc-btn h-8 px-2.5 rounded-md text-[11px] font-bold flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Mặc định</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5" data-testid="keybinds-grid">
              {KEYBIND_LIST.map(({ action, label }) => {
                const isListening = listeningAction === action;
                return (
                  <button
                    key={action}
                    type="button"
                    data-testid={`keybind-${action}`}
                    onClick={() => setListeningAction(isListening ? null : action)}
                    className={`h-9 px-2.5 rounded-md text-xs font-semibold flex items-center justify-between gap-1.5 ${
                      isListening ? 'mc-btn-amber' : 'mc-btn'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span
                      className={`font-mono font-bold px-1.5 py-0.5 rounded-sm text-[11px] shrink-0 ${
                        isListening
                          ? 'bg-[#171a13]/20 text-[#171a13]'
                          : 'bg-[#0e120f] text-[#f4c14b]'
                      }`}
                    >
                      {isListening ? 'Nhấn…' : formatKeyLabel(settings.keybinds[action])}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2 rounded-md bg-[#131814] border border-[#3e463d] p-2.5 text-[11px] text-[#c7bfa9] leading-relaxed">
            <strong className="text-[#faf5e6]">Gợi ý:</strong> Điện thoại chạm để đặt/mở/đánh, giữ lâu
            để đào, vuốt để xoay · PC chọn 1–9 đổi ô, cuộn chuột đổi ô, chuột trái giữ để đào, chuột phải
            đặt/mở · Remote TV: ▲ ▼ đi, ◀ ▶ xoay, OK đặt/mở, giữ OK đào, 0/Đỏ nhảy, Ch± đổi ô, Vàng túi đồ.
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-[#f2e8d2]/14 bg-[#141915]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHtml}
              className="mc-btn h-9 px-3 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Code2 className="w-4 h-4" />
              <span>File .html</span>
            </button>
            <a
              href="./terrablock-tv.html"
              className="mc-btn-amber h-9 px-3 rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Bản TV siêu nhẹ</span>
            </a>
          </div>
          <button
            type="button"
            data-tv-autofocus="true"
            onClick={onClose}
            className="mc-btn-primary h-9 px-5 rounded-md text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
