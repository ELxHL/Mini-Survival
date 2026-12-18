import { useCallback, useEffect, useRef, useState } from 'react';
import { isBlockId } from './game/blocks';
import {
  ASSET_MAP,
  ASSETS_BY_CATEGORY,
  FEATURED_FOUR,
  FEATURED_NPC_ALT,
  isNpcId,
  type AnimState,
  type AssetId,
  type CatalogCategory,
  type ToolTier,
} from './game/catalog';
import { TerraBlockEngine } from './game/engine';
import { downloadStandaloneHtml } from './game/exportHtml';
import type {
  BuildTool,
  GamePhase,
  LightingPreset,
  ViewMode,
} from './game/worldLogic';
import { HudOverlay } from './components/HudOverlay';
import { HtmlPreviewModal, PauseModal } from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TerraBlockEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>(() =>
    shouldAutostart() ? 'playing' : 'title',
  );
  const [mode, setMode] = useState<ViewMode>('world');
  const [tool, setTool] = useState<BuildTool>('place');
  const [category, setCategory] = useState<CatalogCategory>('block');
  const [selectedAsset, setSelectedAsset] = useState<AssetId>('grass');
  const [toolTier, setToolTier] = useState<ToolTier>('diamond');
  const [animState, setAnimState] = useState<AnimState>('idle');
  const [npcLineupPage, setNpcLineupPage] = useState<0 | 1>(0);
  const [lighting, setLighting] = useState<LightingPreset>('day');
  const [explode, setExplode] = useState(0);
  const [wireframe, setWireframe] = useState(false);
  const [blockCount, setBlockCount] = useState(0);
  const [muted, setMuted] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Keep fresh refs so the engine mounts exactly once and callbacks never trigger teardown
  const callbacksRef = useRef({
    onBlockCountChange: (count: number) => setBlockCount(count),
    onWebglError: (msg: string) => setWebglError(msg),
    onLineupPick: (id: AssetId) => {
      const cat = ASSET_MAP[id].category;
      setCategory(cat);
      setSelectedAsset(id);
      setMode('inspect');
      engineRef.current?.setCategory(cat);
      engineRef.current?.setSelectedAsset(id);
      engineRef.current?.setMode('inspect');
      engineRef.current?.playUiTick();
    },
  });

  // Sync body state attribute immediately on every phase transition
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    document.body.dataset.modal = showHtmlModal ? 'open' : 'closed';
  }, [showHtmlModal]);

  // Mount Three.js WebGLRenderer once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new TerraBlockEngine(el, {
      onBlockCountChange: (c) => callbacksRef.current.onBlockCountChange(c),
      onWebglError: (m) => callbacksRef.current.onWebglError(m),
      onLineupPick: (id) => callbacksRef.current.onLineupPick(id),
    });
    engineRef.current = engine;

    if (shouldAutostart()) {
      engine.setPhase('playing');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const startSession = useCallback((initialMode: ViewMode) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setShowHtmlModal(false);
    setMode(initialMode);
    setPhase('playing');
    engineRef.current?.setMode(initialMode);
    engineRef.current?.setPhase('playing');
    engineRef.current?.playUiTick();
  }, []);

  const handleModeChange = useCallback((next: ViewMode) => {
    setMode(next);
    engineRef.current?.setMode(next);
    engineRef.current?.playUiTick();
  }, []);

  const handleToolChange = useCallback((next: BuildTool) => {
    setTool(next);
    engineRef.current?.setTool(next);
    engineRef.current?.playUiTick();
  }, []);

  const handleCategoryChange = useCallback(
    (cat: CatalogCategory) => {
      setCategory(cat);
      engineRef.current?.setCategory(cat);
      if (ASSET_MAP[selectedAsset].category !== cat) {
        const firstId = ASSETS_BY_CATEGORY[cat][0].id;
        setSelectedAsset(firstId);
        engineRef.current?.setSelectedAsset(firstId);
      }
      if (mode === 'world' && (cat === 'tool' || cat === 'item')) {
        setMode('lineup');
        engineRef.current?.setMode('lineup');
      }
      engineRef.current?.playUiTick();
    },
    [mode, selectedAsset],
  );

  const handleSelectAsset = useCallback(
    (id: AssetId) => {
      const cat = ASSET_MAP[id].category;
      const shelf =
        cat === 'npc' && npcLineupPage === 1 ? FEATURED_NPC_ALT : FEATURED_FOUR[cat];
      const notOnShelf = !shelf.includes(id);
      const shouldInspect =
        (mode === 'world' && !isBlockId(id) && !isNpcId(id)) ||
        (mode === 'lineup' && (notOnShelf || selectedAsset === id));
      setSelectedAsset(id);
      engineRef.current?.setSelectedAsset(id);
      if (shouldInspect) {
        setMode('inspect');
        engineRef.current?.setMode('inspect');
      }
      engineRef.current?.playUiTick();
    },
    [mode, selectedAsset, npcLineupPage],
  );

  const handlePickLineupAsset = useCallback((id: AssetId) => {
    setSelectedAsset(id);
    setMode('inspect');
    engineRef.current?.setSelectedAsset(id);
    engineRef.current?.setMode('inspect');
    engineRef.current?.playUiTick();
  }, []);

  const handleToolTierChange = useCallback((tier: ToolTier) => {
    setToolTier(tier);
    engineRef.current?.setToolTier(tier);
    engineRef.current?.playUiTick();
  }, []);

  const handleAnimStateChange = useCallback((state: AnimState) => {
    setAnimState(state);
    engineRef.current?.setAnimState(state);
    engineRef.current?.playUiTick();
  }, []);

  const handleNpcLineupPageChange = useCallback((page: 0 | 1) => {
    setNpcLineupPage(page);
    engineRef.current?.setNpcLineupPage(page);
    engineRef.current?.playUiTick();
  }, []);

  const handleLightingChange = useCallback((preset: LightingPreset) => {
    setLighting(preset);
    engineRef.current?.setLighting(preset);
    engineRef.current?.playUiTick();
  }, []);

  const handleExplodeChange = useCallback((val: number) => {
    setExplode(val);
    engineRef.current?.setExplode(val);
  }, []);

  const handleWireframeToggle = useCallback(() => {
    setWireframe((prev) => {
      const next = !prev;
      engineRef.current?.setWireframe(next);
      engineRef.current?.playUiTick();
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    setShowHtmlModal(false);
    document.body.dataset.state = 'paused';
    setPhase('paused');
    engineRef.current?.setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    document.body.dataset.state = 'playing';
    setPhase('playing');
    engineRef.current?.setPhase('playing');
    engineRef.current?.playUiTick();
  }, []);

  const handleResetWorld = useCallback(() => {
    engineRef.current?.resetWorld(false);
    setMode('world');
    engineRef.current?.setMode('world');
    document.body.dataset.state = 'playing';
    setPhase('playing');
    engineRef.current?.setPhase('playing');
  }, []);

  const handleReturnTitle = useCallback(() => {
    setShowHtmlModal(false);
    setMode('world');
    setExplode(0);
    setWireframe(false);
    engineRef.current?.setExplode(0);
    engineRef.current?.setWireframe(false);
    document.body.dataset.state = 'title';
    setPhase('title');
    engineRef.current?.setPhase('title');
  }, []);

  const handleDownloadHtml = useCallback(() => {
    downloadStandaloneHtml(selectedAsset, toolTier);
    engineRef.current?.playUiTick();
  }, [selectedAsset, toolTier]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target;
      const isTextInput =
        (target instanceof HTMLInputElement &&
          target.type !== 'range' &&
          target.type !== 'button' &&
          target.type !== 'checkbox') ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (showHtmlModal) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setShowHtmlModal(false);
        }
        return;
      }

      if (phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startSession('world');
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!isTextInput) {
          e.preventDefault();
          if (phase === 'playing') handlePause();
          else if (phase === 'paused') handleResume();
        }
        return;
      }

      if (phase !== 'playing' || isTextInput) return;

      if (e.code.startsWith('Digit')) {
        const num = Number(e.code.slice(5));
        const match = ASSETS_BY_CATEGORY[category].find((a) => a.key === num);
        if (match) {
          e.preventDefault();
          handleSelectAsset(match.id);
        }
        return;
      }

      switch (e.code) {
        case 'KeyB':
          handleToolChange('place');
          break;
        case 'KeyX':
          handleToolChange('break');
          break;
        case 'KeyV':
          handleModeChange(
            mode === 'world' ? 'lineup' : mode === 'lineup' ? 'inspect' : 'world',
          );
          break;
        case 'KeyG':
          if (mode === 'inspect') handleWireframeToggle();
          break;
        case 'KeyH':
          setDockOpen((prev) => !prev);
          break;
        case 'KeyM':
          handleToggleMute();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    mode,
    category,
    showHtmlModal,
    startSession,
    handlePause,
    handleResume,
    handleSelectAsset,
    handleToolChange,
    handleModeChange,
    handleWireframeToggle,
    handleToggleMute,
  ]);

  return (
    <main className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="Khung cảnh 3D TerraBlock"
      />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#131b22]">
          <div className="max-w-md rounded-2xl bg-[#1a2229] border border-[#f2e8d2]/20 p-6 text-center flex flex-col items-center gap-3">
            <h1 className="font-display text-xl font-bold text-[#faf4e6]">
              Không thể mở WebGL
            </h1>
            <p className="text-sm text-[#c7bfa9]">{webglError}</p>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="mt-2 px-4 py-2 rounded-lg bg-[#e6a83a] text-[#171b16] text-sm font-semibold cursor-pointer"
            >
              Tải file .html mẫu
            </button>
          </div>
        </div>
      )}

      {!webglError && phase === 'title' && (
        <TitleOverlay
          onStartWorld={() => startSession('world')}
          onStartLineup={() => startSession('lineup')}
        />
      )}

      {!webglError && phase === 'playing' && (
        <HudOverlay
          mode={mode}
          tool={tool}
          category={category}
          selectedAsset={selectedAsset}
          toolTier={toolTier}
          animState={animState}
          npcLineupPage={npcLineupPage}
          lighting={lighting}
          explode={explode}
          wireframe={wireframe}
          blockCount={blockCount}
          muted={muted}
          dockOpen={dockOpen}
          onModeChange={handleModeChange}
          onToolChange={handleToolChange}
          onCategoryChange={handleCategoryChange}
          onSelectAsset={handleSelectAsset}
          onPickLineupAsset={handlePickLineupAsset}
          onToolTierChange={handleToolTierChange}
          onAnimStateChange={handleAnimStateChange}
          onNpcLineupPageChange={handleNpcLineupPageChange}
          onLightingChange={handleLightingChange}
          onExplodeChange={handleExplodeChange}
          onWireframeToggle={handleWireframeToggle}
          onResetCamera={() => engineRef.current?.resetCamera()}
          onToggleDock={() => setDockOpen((prev) => !prev)}
          onToggleMute={handleToggleMute}
          onOpenHtml={() => setShowHtmlModal(true)}
          onDownloadHtml={handleDownloadHtml}
          onPause={handlePause}
        />
      )}

      {!webglError && phase === 'paused' && (
        <PauseModal
          blockCount={blockCount}
          selectedAsset={selectedAsset}
          toolTier={toolTier}
          onResume={handleResume}
          onResetWorld={handleResetWorld}
          onDownloadHtml={handleDownloadHtml}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {showHtmlModal && (
        <HtmlPreviewModal
          selectedAsset={selectedAsset}
          toolTier={toolTier}
          onClose={() => setShowHtmlModal(false)}
          onDownload={handleDownloadHtml}
        />
      )}
    </main>
  );
}
