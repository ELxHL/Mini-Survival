import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { isBlockId } from '../game/blocks';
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
} from '../game/catalog';
import { TerraBlockEngine } from '../game/engine';
import { downloadStandaloneHtml } from '../game/exportHtml';
import type {
  BuildTool,
  LightingPreset,
  ViewMode,
} from '../game/worldLogic';
import { HudOverlay } from './HudOverlay';
import { HtmlPreviewModal, PauseModal } from './Modals';

interface ShowcaseViewProps {
  initialMuted: boolean;
  onExit: () => void;
}

export function ShowcaseView({ initialMuted, onExit }: ShowcaseViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TerraBlockEngine | null>(null);

  const [paused, setPaused] = useState(false);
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
  const [muted, setMuted] = useState(initialMuted);
  const [dockOpen, setDockOpen] = useState(true);
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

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

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new TerraBlockEngine(el, {
      onBlockCountChange: (c) => callbacksRef.current.onBlockCountChange(c),
      onWebglError: (m) => callbacksRef.current.onWebglError(m),
      onLineupPick: (id) => callbacksRef.current.onLineupPick(id),
    });
    engine.setMuted(initialMuted);
    engine.setPhase('playing');
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [initialMuted]);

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

  const handleDownloadHtml = useCallback(() => {
    downloadStandaloneHtml(selectedAsset, toolTier);
    engineRef.current?.playUiTick();
  }, [selectedAsset, toolTier]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (showHtmlModal) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setShowHtmlModal(false);
        }
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPaused((p) => {
          const next = !p;
          engineRef.current?.setPhase(next ? 'paused' : 'playing');
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHtmlModal]);

  return (
    <div className="fixed inset-0 w-full h-full">
      <div
        ref={mountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="Thư viện 3D TerraBlock"
      />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#131b22]">
          <div className="mc-panel max-w-md rounded-lg p-6 text-center flex flex-col items-center gap-3">
            <h2 className="font-display text-lg font-bold text-[#faf5e6]">Không thể mở WebGL</h2>
            <p className="text-xs text-[#c7bfa9]">{webglError}</p>
            <button type="button" onClick={onExit} className="mc-btn-primary h-10 px-4 rounded-md text-sm font-bold">
              Quay lại menu
            </button>
          </div>
        </div>
      )}

      {!webglError && !paused && (
        <>
          <button
            type="button"
            onClick={onExit}
            aria-label="Quay lại menu chính"
            className="mc-btn fixed top-[max(3.8rem,calc(env(safe-area-inset-top)+3.3rem))] left-3 sm:top-[4.75rem] sm:left-6 z-20 h-8 sm:h-9 px-2.5 sm:px-3 rounded-md text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>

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
            onPause={() => {
              setPaused(true);
              engineRef.current?.setPhase('paused');
            }}
          />
        </>
      )}

      {!webglError && paused && (
        <PauseModal
          blockCount={blockCount}
          selectedAsset={selectedAsset}
          toolTier={toolTier}
          onResume={() => {
            setPaused(false);
            engineRef.current?.setPhase('playing');
          }}
          onResetWorld={() => {
            engineRef.current?.resetWorld(false);
            setMode('world');
            engineRef.current?.setMode('world');
            setPaused(false);
            engineRef.current?.setPhase('playing');
          }}
          onDownloadHtml={handleDownloadHtml}
          onReturnTitle={onExit}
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
    </div>
  );
}
