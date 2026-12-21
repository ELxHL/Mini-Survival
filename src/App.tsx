import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CreateWorldScreen,
  MainMenu,
  SettingsModal,
  WorldsScreen,
} from './components/MenuScreens';
import { HtmlPreviewModal } from './components/Modals';
import { ShowcaseView } from './components/ShowcaseView';
import {
  BagCraftingModal,
  ChestLootModal,
  FurnaceModal,
  GameOverModal,
  SurvivalHud,
  SurvivalPauseModal,
} from './components/SurvivalHud';
import { downloadStandaloneHtml } from './game/exportHtml';
import { type HudSnapshot, SurvivalEngine } from './game/survivalEngine';
import {
  createWorldRecord,
  deleteWorldRecord,
  detectTvDevice,
  listSavedWorlds,
  loadSettings,
  makeRandomSeedText,
  pickRandomBiome,
  resolveDeviceProfile,
  saveSettings,
  saveWorldRecord,
  type ActiveChestModalState,
  type GameSettings,
  type SavedWorldRecord,
} from './game/survivalState';
import type { BiomePreset, SurvivalMode, WorldSize } from './game/worldGen';

type AppScreen = 'title' | 'worlds' | 'create' | 'playing' | 'paused' | 'gameover' | 'showcase';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0,
  );
}

function makeDefaultPreviewWorld(): SavedWorldRecord {
  return createWorldRecord({
    name: 'Thế Giới Ngẫu Nhiên',
    seedText: makeRandomSeedText(),
    mode: 'survival',
    biome: pickRandomBiome(),
    size: 'medium',
    caves: true,
    structures: true,
  });
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedWorlds, setSavedWorlds] = useState<SavedWorldRecord[]>(() => listSavedWorlds());
  const [activeWorld, setActiveWorld] = useState<SavedWorldRecord>(() => {
    const existing = listSavedWorlds();
    return existing.length > 0 ? existing[0] : makeDefaultPreviewWorld();
  });
  const [screen, setScreen] = useState<AppScreen>(() =>
    shouldAutostart() ? 'playing' : 'title',
  );
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showBag, setShowBag] = useState(false);
  const [bagMode, setBagMode] = useState<'bag' | 'crafting'>('bag');
  const [showFurnace, setShowFurnace] = useState(false);
  const [chestLoot, setChestLoot] = useState<ActiveChestModalState | null>(null);
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [gameOverStats, setGameOverStats] = useState<{
    dayCount: number;
    blocksMined: number;
    mobsDefeated: number;
  } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [isTouchDevice] = useState<boolean>(() => detectTouchDevice());
  const [isTvDevice] = useState<boolean>(() => detectTvDevice());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen =
    typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen);
  const deviceProfile = resolveDeviceProfile(settings.deviceMode, isTouchDevice, isTvDevice);
  const activeIsTv = deviceProfile.isTv;
  const showTouch =
    settings.touchMode === 'on'
      ? true
      : settings.touchMode === 'off'
        ? false
        : deviceProfile.isMobile;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SurvivalEngine | null>(null);
  const activeWorldRef = useRef(activeWorld);
  activeWorldRef.current = activeWorld;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const persistCurrentWorld = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const snap = engine.exportSnapshot();
    activeWorldRef.current = snap;
    setActiveWorld(snap);
    setSavedWorlds(saveWorldRecord(snap));
  }, []);

  const callbacksRef = useRef({
    onHudUpdate: (snap: HudSnapshot) => setHud(snap),
    onPauseRequest: () => {
      setShowBag(false);
      setShowFurnace(false);
      setScreen('paused');
      engineRef.current?.setPhase('paused');
      persistCurrentWorld();
    },
    onOpenBag: (mode: 'bag' | 'crafting' = 'bag') => {
      if (document.pointerLockElement) document.exitPointerLock?.();
      setShowFurnace(false);
      setChestLoot(null);
      setBagMode(mode);
      setShowBag(true);
      engineRef.current?.setPhase('paused');
    },
    onOpenFurnace: () => {
      if (document.pointerLockElement) document.exitPointerLock?.();
      setShowBag(false);
      setChestLoot(null);
      setShowFurnace(true);
      engineRef.current?.setPhase('paused');
    },
    onOpenChest: (chest: ActiveChestModalState) => {
      if (document.pointerLockElement) document.exitPointerLock?.();
      setShowBag(false);
      setShowFurnace(false);
      setChestLoot(chest);
      engineRef.current?.setPhase('paused');
    },
    onGameOver: (stats: { dayCount: number; blocksMined: number; mobsDefeated: number }) => {
      setShowBag(false);
      setShowFurnace(false);
      setChestLoot(null);
      setGameOverStats(stats);
      setScreen('gameover');
    },
    onWebglError: (msg: string) => setWebglError(msg),
  });
  callbacksRef.current.onPauseRequest = () => {
    setShowBag(false);
    setShowFurnace(false);
    setChestLoot(null);
    setScreen('paused');
    engineRef.current?.setPhase('paused');
    persistCurrentWorld();
  };

  // Sync TV font scale class
  useEffect(() => {
    document.documentElement.classList.toggle('tv-scale', settings.tvScale);
  }, [settings.tvScale]);

  // Sync body state attribute for crisp verification & styling hooks
  useEffect(() => {
    document.body.dataset.state =
      screen === 'playing' && !showBag && !showFurnace && !chestLoot
        ? 'playing'
        : screen === 'paused' || showBag || showFurnace || Boolean(chestLoot)
          ? 'paused'
          : screen === 'gameover'
            ? 'gameover'
            : 'title';
  }, [screen, showBag, showFurnace, chestLoot]);

  // Mount SurvivalEngine lazily after initial paint (keeps 1 WebGL context max and lets TVs show the menu immediately)
  const isShowcase = screen === 'showcase';
  useEffect(() => {
    if (isShowcase) {
      setEngineReady(false);
      return;
    }
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    let engine: SurvivalEngine | null = null;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        engine = new SurvivalEngine(el, activeWorldRef.current, settingsRef.current, {
          onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
          onPauseRequest: () => callbacksRef.current.onPauseRequest(),
          onOpenBag: (mode) => callbacksRef.current.onOpenBag(mode),
          onOpenFurnace: () => callbacksRef.current.onOpenFurnace(),
          onOpenChest: (chest) => callbacksRef.current.onOpenChest(chest),
          onGameOver: (st) => callbacksRef.current.onGameOver(st),
          onWebglError: (m) => callbacksRef.current.onWebglError(m),
        });
      } catch (err) {
        callbacksRef.current.onWebglError(
          err instanceof Error ? err.message : 'Không thể khởi tạo engine 3D trên trình duyệt này.',
        );
        return;
      }
      engineRef.current = engine;
      setEngineReady(true);

      if (screenRef.current === 'playing') {
        engine.setPhase('playing');
        document.body.dataset.state = 'playing';
      } else {
        engine.setPhase('menu');
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (engine) {
        engine.dispose();
      }
      engineRef.current = null;
    };
  }, [isShowcase]);

  // Periodic background auto-save every 30s via requestIdleCallback (no React re-render during active play)
  useEffect(() => {
    if (screen !== 'playing') return;
    let idleId = 0;
    const scheduleSilentSave = () => {
      const runSave = () => {
        const engine = engineRef.current;
        if (!engine || screenRef.current !== 'playing') return;
        const snap = engine.exportSnapshot();
        activeWorldRef.current = snap;
        saveWorldRecord(snap);
      };
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(runSave, { timeout: 2000 });
      } else {
        idleId = window.setTimeout(runSave, 0);
      }
    };
    const id = window.setInterval(scheduleSilentSave, 30000);
    const onBeforeUnload = () => persistCurrentWorld();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.clearInterval(id);
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      } else if (idleId) {
        window.clearTimeout(idleId);
      }
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [screen, persistCurrentWorld]);

  // Track fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  // Global mute toggle (M) & customizable bag key to close bag
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || showSettings) return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
      const bagCode = settingsRef.current.keybinds?.bag || 'KeyE';
      if (e.code === 'KeyM') {
        handleUpdateSettings({ ...settingsRef.current, muted: !settingsRef.current.muted });
      } else if (e.code === bagCode && showBag && screenRef.current === 'playing') {
        e.preventDefault();
        setShowBag(false);
        engineRef.current?.setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBag, showSettings, handleUpdateSettings]);

  const startWorld = useCallback((record: SavedWorldRecord, reloadIfDifferent = true) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const isSame = activeWorldRef.current.id === record.id;
    activeWorldRef.current = record;
    setActiveWorld(record);
    setSavedWorlds(saveWorldRecord(record));
    setShowBag(false);
    setShowFurnace(false);
    setChestLoot(null);
    setShowSettings(false);
    setGameOverStats(null);
    if (engineRef.current && (reloadIfDifferent || !isSame)) {
      if (!isSame || reloadIfDifferent) {
        engineRef.current.loadWorld(record, false);
      }
    }
    document.body.dataset.state = 'playing';
    setScreen('playing');
    engineRef.current?.setPhase('playing');
    engineRef.current?.playUiTick();
  }, []);

  const handleQuickPlay = useCallback(() => {
    const target = savedWorlds.length > 0 ? savedWorlds[0] : activeWorldRef.current;
    const isSame = activeWorldRef.current.id === target.id;
    startWorld(target, !isSame);
  }, [savedWorlds, startWorld]);

  const handleRandomWorld = useCallback(() => {
    const idx = savedWorlds.length + 1;
    const rec = createWorldRecord({
      name: `Bản Đồ #${idx}`,
      seedText: makeRandomSeedText(),
      mode: 'survival',
      biome: pickRandomBiome(),
      size: 'medium',
      caves: true,
      structures: true,
    });
    startWorld(rec, true);
  }, [savedWorlds.length, startWorld]);

  const handleCreateWorld = useCallback(
    (params: {
      name: string;
      seedText: string;
      mode: SurvivalMode;
      biome: BiomePreset;
      size: WorldSize;
      caves: boolean;
      structures: boolean;
    }) => {
      const rec = createWorldRecord(params);
      startWorld(rec, true);
    },
    [startWorld],
  );

  const handleDeleteWorld = useCallback((id: string) => {
    const next = deleteWorldRecord(id);
    setSavedWorlds(next);
    if (activeWorldRef.current.id === id) {
      const fallback = next.length > 0 ? next[0] : makeDefaultPreviewWorld();
      activeWorldRef.current = fallback;
      setActiveWorld(fallback);
      engineRef.current?.loadWorld(fallback);
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!canFullscreen) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, [canFullscreen]);

  const handleDownloadHtml = useCallback(() => {
    engineRef.current?.playUiTick();
    downloadStandaloneHtml('grass', 'diamond');
  }, []);

  const handleResume = useCallback(() => {
    setShowBag(false);
    setShowFurnace(false);
    setChestLoot(null);
    setShowSettings(false);
    document.body.dataset.state = 'playing';
    setScreen('playing');
    engineRef.current?.setPhase('playing');
    engineRef.current?.playUiTick();
  }, []);

  const handleSaveAndExit = useCallback(() => {
    persistCurrentWorld();
    setShowBag(false);
    setShowFurnace(false);
    setChestLoot(null);
    setShowSettings(false);
    setGameOverStats(null);
    document.body.dataset.state = 'title';
    setScreen('title');
    engineRef.current?.setPhase('menu');
    engineRef.current?.playUiTick();
  }, [persistCurrentWorld]);

  const handleRespawn = useCallback(() => {
    setGameOverStats(null);
    document.body.dataset.state = 'playing';
    setScreen('playing');
    engineRef.current?.respawn();
  }, []);

  if (isShowcase) {
    return (
      <main className="relative w-full h-full overflow-hidden bg-[#1b2e3d]">
        <ShowcaseView
          initialMuted={settings.muted}
          onExit={() => {
            setScreen('title');
          }}
        />
      </main>
    );
  }

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1b2e3d]">
      {/* Live 3D survival world canvas (rotates smoothly behind menus too) */}
      <div
        ref={mountRef}
        data-testid="survival-canvas"
        className="fixed inset-0 w-full h-full"
        aria-label="Thế giới sinh tồn 3D TerraBlock"
      />

      {!webglError && !engineReady && screen === 'playing' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#1b2e3d] text-center safe-pad">
          <div className="font-display text-2xl font-extrabold text-[#faf5e6]">Đang dựng thế giới 3D…</div>
          <p className="text-xs sm:text-sm text-[#cfd9df] max-w-sm">
            TV hoặc điện thoại đời cũ có thể mất vài giây để tải xong địa hình.
          </p>
          <a
            href="./terrablock-tv.html"
            className="mc-btn-amber h-10 px-4 rounded-md text-xs sm:text-sm font-bold flex items-center justify-center mt-1"
          >
            Chuyển sang bản TV siêu nhẹ
          </a>
        </div>
      )}

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center safe-pad bg-[#131b22]">
          <div className="mc-panel max-w-md rounded-lg p-6 text-center flex flex-col items-center gap-3">
            <h1 className="font-display text-xl font-bold text-[#faf5e6]">Thiết bị chưa hỗ trợ bản đầy đủ</h1>
            <p className="text-xs text-[#cfc7b4] break-words">{webglError}</p>
            <div className="flex flex-wrap justify-center gap-2 mt-1">
              <a
                href="./terrablock-tv.html"
                autoFocus
                className="mc-btn-amber h-10 px-4 rounded-md text-sm font-bold flex items-center justify-center"
              >
                Chơi ngay bản TV siêu nhẹ
              </a>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mc-btn-primary h-10 px-4 rounded-md text-sm font-bold"
              >
                Tải lại
              </button>
            </div>
          </div>
        </div>
      )}

      {!webglError && screen === 'title' && !showSettings && !showHtmlModal && (
        <MainMenu
          hasSavedWorld={savedWorlds.length > 0}
          isTv={activeIsTv}
          onQuickPlay={handleQuickPlay}
          onRandomWorld={handleRandomWorld}
          onOpenWorlds={() => {
            engineRef.current?.playUiTick();
            setScreen('worlds');
          }}
          onOpenShowcase={() => {
            engineRef.current?.playUiTick();
            setScreen('showcase');
          }}
          onOpenSettings={() => {
            engineRef.current?.playUiTick();
            setShowSettings(true);
          }}
        />
      )}

      {!webglError && screen === 'worlds' && (
        <WorldsScreen
          worlds={savedWorlds}
          onPlayWorld={(w) => startWorld(w, true)}
          onCreateNew={() => {
            engineRef.current?.playUiTick();
            setScreen('create');
          }}
          onDeleteWorld={handleDeleteWorld}
          onBack={() => {
            engineRef.current?.playUiTick();
            setScreen('title');
          }}
        />
      )}

      {!webglError && screen === 'create' && (
        <CreateWorldScreen
          defaultIndex={savedWorlds.length + 1}
          onCreate={handleCreateWorld}
          onBack={() => {
            engineRef.current?.playUiTick();
            setScreen('worlds');
          }}
        />
      )}

      {!webglError && screen === 'playing' && hud && !showBag && !showFurnace && !chestLoot && (
        <SurvivalHud
          hud={hud}
          muted={settings.muted}
          showTouch={showTouch}
          showTvDpad={settings.tvDpad}
          showFps={settings.showFps}
          isTv={activeIsTv}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onSelectSlot={(i) => engineRef.current?.selectSlot(i)}
          onToggleCamera={() => engineRef.current?.toggleCameraView()}
          onOpenBag={() => {
            setBagMode('bag');
            setShowBag(true);
            engineRef.current?.setPhase('paused');
            engineRef.current?.playUiTick();
          }}
          onOpenFurnace={() => {
            setShowFurnace(true);
            engineRef.current?.setPhase('paused');
            engineRef.current?.playUiTick();
          }}
          onRestMorning={() => engineRef.current?.restUntilMorning()}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={() => handleUpdateSettings({ ...settings, muted: !settings.muted })}
          onPause={() => {
            setScreen('paused');
            engineRef.current?.setPhase('paused');
            persistCurrentWorld();
          }}
          onMoveAxis={(x, y) => engineRef.current?.setMoveAxis(x, y)}
          onTurnAxis={(x, y) => engineRef.current?.setTurnAxis(x, y)}
          onLookDelta={(dx, dy) => engineRef.current?.addLookDelta(dx, dy)}
          onCanvasTap={(x, y) => engineRef.current?.handleCanvasTap(x, y)}
          onStartTouchMine={(x, y) => engineRef.current?.startTouchMine(x, y)}
          onMoveTouchMine={(x, y) => engineRef.current?.moveTouchMine(x, y)}
          onStopTouchMine={() => engineRef.current?.stopTouchMine()}
          onMineHeld={(held) => engineRef.current?.setMineHeld(held)}
          onUse={() => engineRef.current?.triggerUse()}
          onJump={() => engineRef.current?.triggerJump()}
          onToggleFly={() => engineRef.current?.toggleFly()}
          onToggleSprint={() => engineRef.current?.toggleSprint()}
        />
      )}

      {!webglError && screen === 'playing' && chestLoot && (
        <ChestLootModal
          chest={chestLoot}
          hud={hud}
          onDeposit={(source, index, all) => {
            const eng = engineRef.current;
            if (!eng) return;
            const nextItems = eng.depositToChest(chestLoot.key, source, index, all);
            setChestLoot((prev) => (prev ? { ...prev, storageItems: nextItems } : null));
          }}
          onWithdraw={(chestIndex, all) => {
            const eng = engineRef.current;
            if (!eng) return;
            const nextItems = eng.withdrawFromChest(chestLoot.key, chestIndex, all);
            setChestLoot((prev) => (prev ? { ...prev, storageItems: nextItems } : null));
          }}
          onSwitchToStorage={() => {
            setChestLoot((prev) =>
              prev ? { ...prev, isStorage: true, storageItems: prev.storageItems ?? [] } : null,
            );
          }}
          onClose={() => {
            setChestLoot(null);
            persistCurrentWorld();
            engineRef.current?.setPhase('playing');
            engineRef.current?.playUiTick();
          }}
        />
      )}

      {!webglError && screen === 'playing' && hud && showBag && (
        <BagCraftingModal
          hud={hud}
          modalMode={bagMode}
          onSelectSlot={(i) => engineRef.current?.selectSlot(i)}
          onEquipBagItem={(idx) => engineRef.current?.equipBagItem(idx)}
          onEquipCreativeAsset={(id, tier) => engineRef.current?.equipCreativeAsset(id, tier)}
          onDropHotbarItem={(slotIdx, all) => engineRef.current?.dropHotbarItem(slotIdx, all)}
          onDropBagItem={(bagIdx, all) => engineRef.current?.dropBagItem(bagIdx, all)}
          onCraft={(key) => {
            engineRef.current?.craftByKey(key);
          }}
          onOpenFurnace={() => {
            setShowBag(false);
            setShowFurnace(true);
            engineRef.current?.playUiTick();
          }}
          onClose={() => {
            setShowBag(false);
            persistCurrentWorld();
            engineRef.current?.setPhase('playing');
          }}
        />
      )}

      {!webglError && screen === 'playing' && hud && showFurnace && (
        <FurnaceModal
          hud={hud}
          onAddFuel={(id) => {
            engineRef.current?.addFurnaceFuel(id);
          }}
          onStartSmelt={(key) => {
            engineRef.current?.startFurnaceSmelt(key);
          }}
          onCollect={() => {
            engineRef.current?.collectFurnaceOutput();
          }}
          onOpenCrafting={() => {
            setShowFurnace(false);
            setBagMode('crafting');
            setShowBag(true);
            engineRef.current?.playUiTick();
          }}
          onClose={() => {
            setShowFurnace(false);
            persistCurrentWorld();
            engineRef.current?.setPhase('playing');
          }}
        />
      )}

      {!webglError && screen === 'paused' && hud && !showSettings && !showHtmlModal && (
        <SurvivalPauseModal
          hud={hud}
          onResume={handleResume}
          onOpenSettings={() => {
            engineRef.current?.playUiTick();
            setShowSettings(true);
          }}
          onSaveAndExit={handleSaveAndExit}
        />
      )}

      {!webglError && screen === 'gameover' && gameOverStats && (
        <GameOverModal
          stats={gameOverStats}
          onRespawn={handleRespawn}
          onExitMenu={handleSaveAndExit}
        />
      )}

      {showSettings && !showHtmlModal && (
        <SettingsModal
          settings={settings}
          onChange={handleUpdateSettings}
          onOpenHtml={() => setShowHtmlModal(true)}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showHtmlModal && (
        <HtmlPreviewModal
          selectedAsset="grass"
          toolTier="diamond"
          onClose={() => setShowHtmlModal(false)}
          onDownload={handleDownloadHtml}
        />
      )}
    </main>
  );
}
