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
  GameOverModal,
  SurvivalHud,
  SurvivalPauseModal,
} from './components/SurvivalHud';
import { downloadStandaloneHtml } from './game/exportHtml';
import { SurvivalEngine, type HudSnapshot } from './game/survivalEngine';
import {
  createWorldRecord,
  deleteWorldRecord,
  listSavedWorlds,
  loadSettings,
  saveSettings,
  saveWorldRecord,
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
    name: 'Thung Lũng Xanh',
    seedText: '10428',
    mode: 'survival',
    biome: 'plains',
    size: 'small',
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
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [gameOverStats, setGameOverStats] = useState<{
    dayCount: number;
    blocksMined: number;
    mobsDefeated: number;
  } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isTouchDevice] = useState<boolean>(() => detectTouchDevice());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen =
    typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen);
  const showTouch =
    settings.touchMode === 'on' ? true : settings.touchMode === 'off' ? false : isTouchDevice;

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
      setScreen('paused');
      engineRef.current?.setPhase('paused');
      persistCurrentWorld();
    },
    onOpenBag: () => {
      if (document.pointerLockElement) document.exitPointerLock?.();
      setShowBag(true);
      engineRef.current?.setPhase('paused');
    },
    onGameOver: (stats: { dayCount: number; blocksMined: number; mobsDefeated: number }) => {
      setShowBag(false);
      setGameOverStats(stats);
      setScreen('gameover');
    },
    onWebglError: (msg: string) => setWebglError(msg),
  });
  callbacksRef.current.onPauseRequest = () => {
    setShowBag(false);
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
      screen === 'playing' && !showBag
        ? 'playing'
        : screen === 'paused' || showBag
          ? 'paused'
          : screen === 'gameover'
            ? 'gameover'
            : 'title';
  }, [screen, showBag]);

  // Mount SurvivalEngine whenever not in the standalone ShowcaseView (keeps 1 WebGL context max)
  const isShowcase = screen === 'showcase';
  useEffect(() => {
    if (isShowcase) return;
    const el = mountRef.current;
    if (!el) return;

    const engine = new SurvivalEngine(el, activeWorldRef.current, settingsRef.current, {
      onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
      onPauseRequest: () => callbacksRef.current.onPauseRequest(),
      onOpenBag: () => callbacksRef.current.onOpenBag(),
      onGameOver: (st) => callbacksRef.current.onGameOver(st),
      onWebglError: (m) => callbacksRef.current.onWebglError(m),
    });
    engineRef.current = engine;

    if (screenRef.current === 'playing') {
      engine.setPhase('playing');
      document.body.dataset.state = 'playing';
    } else {
      engine.setPhase('menu');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [isShowcase]);

  // Periodic auto-save while playing & on page unload
  useEffect(() => {
    if (screen !== 'playing') return;
    const id = window.setInterval(() => {
      persistCurrentWorld();
    }, 12000);
    const onBeforeUnload = () => persistCurrentWorld();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.clearInterval(id);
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

  // Global mute toggle (M) & E key to close bag
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyM') {
        handleUpdateSettings({ ...settingsRef.current, muted: !settingsRef.current.muted });
      } else if (e.code === 'KeyE' && showBag && screenRef.current === 'playing') {
        e.preventDefault();
        setShowBag(false);
        engineRef.current?.setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBag, handleUpdateSettings]);

  const startWorld = useCallback((record: SavedWorldRecord, reloadIfDifferent = true) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const isSame = activeWorldRef.current.id === record.id;
    activeWorldRef.current = record;
    setActiveWorld(record);
    setSavedWorlds(saveWorldRecord(record));
    setShowBag(false);
    setShowSettings(false);
    setGameOverStats(null);
    if (engineRef.current && (reloadIfDifferent || !isSame)) {
      if (!isSame || reloadIfDifferent) {
        engineRef.current.loadWorld(record);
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
    downloadStandaloneHtml('grass', 'diamond');
    engineRef.current?.playUiTick();
  }, []);

  const handleResume = useCallback(() => {
    setShowBag(false);
    setShowSettings(false);
    document.body.dataset.state = 'playing';
    setScreen('playing');
    engineRef.current?.setPhase('playing');
    engineRef.current?.playUiTick();
  }, []);

  const handleSaveAndExit = useCallback(() => {
    persistCurrentWorld();
    setShowBag(false);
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
      <main className="relative w-full h-full overflow-hidden">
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

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center safe-pad bg-[#131b22]">
          <div className="mc-panel max-w-md rounded-lg p-6 text-center flex flex-col items-center gap-3">
            <h1 className="font-display text-xl font-bold text-[#faf5e6]">Không thể mở WebGL</h1>
            <p className="text-xs text-[#cfc7b4]">{webglError}</p>
            <div className="flex gap-2 mt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mc-btn-primary h-10 px-4 rounded-md text-sm font-bold"
              >
                Tải lại
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="mc-btn-amber h-10 px-4 rounded-md text-sm font-bold"
              >
                Tải file .html
              </button>
            </div>
          </div>
        </div>
      )}

      {!webglError && screen === 'title' && !showSettings && !showHtmlModal && (
        <MainMenu
          hasSavedWorld={savedWorlds.length > 0}
          onQuickPlay={handleQuickPlay}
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

      {!webglError && screen === 'playing' && hud && !showBag && (
        <SurvivalHud
          hud={hud}
          muted={settings.muted}
          showTouch={showTouch}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onSelectSlot={(i) => engineRef.current?.selectSlot(i)}
          onToggleCamera={() => engineRef.current?.toggleCameraView()}
          onOpenBag={() => {
            setShowBag(true);
            engineRef.current?.setPhase('paused');
            engineRef.current?.playUiTick();
          }}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={() => handleUpdateSettings({ ...settings, muted: !settings.muted })}
          onPause={() => {
            setScreen('paused');
            engineRef.current?.setPhase('paused');
            persistCurrentWorld();
          }}
          onMoveAxis={(x, y) => engineRef.current?.setMoveAxis(x, y)}
          onLookDelta={(dx, dy) => engineRef.current?.addLookDelta(dx, dy)}
          onMineHeld={(held) => engineRef.current?.setMineHeld(held)}
          onUse={() => engineRef.current?.triggerUse()}
          onJump={() => engineRef.current?.triggerJump()}
          onToggleFly={() => engineRef.current?.toggleFly()}
        />
      )}

      {!webglError && screen === 'playing' && hud && showBag && (
        <BagCraftingModal
          hud={hud}
          onSelectSlot={(i) => engineRef.current?.selectSlot(i)}
          onEquipBagItem={(idx) => engineRef.current?.equipBagItem(idx)}
          onEquipCreativeAsset={(id, tier) => engineRef.current?.equipCreativeAsset(id, tier)}
          onCraft={(key) => {
            engineRef.current?.craftByKey(key);
          }}
          onClose={() => {
            setShowBag(false);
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
