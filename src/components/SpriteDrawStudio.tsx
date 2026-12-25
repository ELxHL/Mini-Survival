import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import {
  Check,
  Circle,
  CopyPlus,
  Download,
  Eraser,
  Eye,
  FlipHorizontal2,
  ImagePlus,
  Layers,
  Minus,
  PaintBucket,
  Paintbrush,
  Pause,
  Pipette,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  SPRITE_CANVAS_SIZE,
  SPRITE_PRESETS,
  deleteSpriteProject,
  generateSpritesExportHtml,
  loadAllSpriteProjects,
  parseSpritesFromHtml,
  resolveAnimatedFrameIndex,
  saveSpriteProject,
  summarizeDrawnSprites,
  type SpriteCategory,
  type SpritePresetDef,
  type SpriteProject,
} from '../game/spriteStudioStore';

export type DrawTool = 'brush' | 'eraser' | 'fill' | 'eyedropper' | 'line' | 'rect' | 'circle';

const COLOR_PALETTE: readonly string[] = [
  '#2a221d', // Ink outline
  '#0f172a', // Charcoal
  '#ffffff', // White
  '#cbd5e1', // Silver
  '#64748b', // Slate
  '#f8d0b0', // Light skin
  '#e0a477', // Warm skin
  '#a66a3e', // Wood brown
  '#6e3f1d', // Dark bark
  '#ef4444', // Crimson
  '#b91c1c', // Deep red
  '#f97316', // Bright orange
  '#facc15', // Gold yellow
  '#fef08a', // Cream highlight
  '#84cc16', // Lime leaf
  '#22c55e', // Emerald
  '#15803d', // Forest green
  '#14b8a6', // Teal
  '#38bdf8', // Sky cyan
  '#2563eb', // Cobalt blue
  '#1e3a8a', // Royal navy
  '#8b5cf6', // Arcane violet
  '#a855f7', // Purple
  '#ec4899', // Blossom pink
  '#f472b6', // Rose
  '#78350f', // Leather
  '#fbbf24', // Amber
  '#34d399', // Mint
];

const BRUSH_SIZES = [2, 5, 10, 18, 28] as const;
const FPS_OPTIONS = [2, 4, 6, 8, 12] as const;
const EXPORT_HTML_FILENAME = 'nhan-vat-thap-quai-da-ve.html';

interface SpriteDrawStudioProps {
  onClose: () => void;
  onSpritesChanged: () => void;
}

function triggerHtmlDownload(html: string, fileName: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

function rgbaToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Check if an offscreen canvas actually has any visible non-transparent pixel */
function canvasHasVisiblePixels(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 10) return true;
  }
  return false;
}

/** Flood-fills transparent alpha from outer edges over white/near-white background pixels */
function stripWhiteOuterBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const visited = new Uint8Array(w * h);
  const stack: number[] = [];

  const isNearWhite = (idx: number): boolean => {
    const p = idx * 4;
    const a = data[p + 3];
    if (a < 20) return true;
    return data[p] >= 232 && data[p + 1] >= 232 && data[p + 2] >= 232;
  };

  for (let x = 0; x < w; x++) {
    stack.push(x);
    stack.push((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    stack.push(y * w);
    stack.push(y * w + (w - 1));
  }

  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (visited[cur]) continue;
    visited[cur] = 1;
    if (!isNearWhite(cur)) continue;
    data[cur * 4 + 3] = 0;

    const x = cur % w;
    const y = (cur - x) / w;
    if (x > 0) stack.push(cur - 1);
    if (x < w - 1) stack.push(cur + 1);
    if (y > 0) stack.push(cur - w);
    if (y < h - 1) stack.push(cur + w);
  }

  ctx.putImageData(img, 0, 0);
}

/** Fast tolerance flood-fill for paint bucket tool */
function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillRgba: [number, number, number, number],
  tolerance = 28,
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sx = Math.max(0, Math.min(w - 1, Math.floor(startX)));
  const sy = Math.max(0, Math.min(h - 1, Math.floor(startY)));

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const p0 = (sy * w + sx) * 4;
  const sr = d[p0];
  const sg = d[p0 + 1];
  const sb = d[p0 + 2];
  const sa = d[p0 + 3];

  if (
    Math.abs(sr - fillRgba[0]) <= 3 &&
    Math.abs(sg - fillRgba[1]) <= 3 &&
    Math.abs(sb - fillRgba[2]) <= 3 &&
    Math.abs(sa - fillRgba[3]) <= 3
  ) {
    return;
  }

  const visited = new Uint8Array(w * h);
  const stack: number[] = [sy * w + sx];

  const matches = (idx: number): boolean => {
    const p = idx * 4;
    if (sa < 20) return d[p + 3] < 36;
    if (d[p + 3] < 20) return false;
    return (
      Math.abs(d[p] - sr) <= tolerance &&
      Math.abs(d[p + 1] - sg) <= tolerance &&
      Math.abs(d[p + 2] - sb) <= tolerance &&
      Math.abs(d[p + 3] - sa) <= tolerance + 20
    );
  };

  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (visited[cur]) continue;
    visited[cur] = 1;
    if (!matches(cur)) continue;

    const p = cur * 4;
    d[p] = fillRgba[0];
    d[p + 1] = fillRgba[1];
    d[p + 2] = fillRgba[2];
    d[p + 3] = fillRgba[3];

    const x = cur % w;
    const y = (cur - x) / w;
    if (x > 0) stack.push(cur - 1);
    if (x < w - 1) stack.push(cur + 1);
    if (y > 0) stack.push(cur - w);
    if (y < h - 1) stack.push(cur + w);
  }

  ctx.putImageData(img, 0, 0);
}

export function SpriteDrawStudio({ onClose, onSpritesChanged }: SpriteDrawStudioProps) {
  const [savedMap, setSavedMap] = useState<Record<string, SpriteProject>>(() =>
    loadAllSpriteProjects(),
  );
  const [selectedId, setSelectedId] = useState<string>(SPRITE_PRESETS[0].id);

  // Active project workspace state
  const [projName, setProjName] = useState<string>(SPRITE_PRESETS[0].name);
  const [projCat, setProjCat] = useState<SpriteCategory>(SPRITE_PRESETS[0].category);
  const [fps, setFps] = useState<number>(6);
  const [useInGame, setUseInGame] = useState<boolean>(true);
  const [frames, setFrames] = useState<string[]>(['']);
  const [activeFrameIdx, setActiveFrameIdx] = useState<number>(0);

  // Drawing tool state
  const [tool, setTool] = useState<DrawTool>('brush');
  const [color, setColor] = useState<string>('#2a221d');
  const [brushSize, setBrushSize] = useState<number>(6);
  const [onionSkin, setOnionSkin] = useState<boolean>(true);
  const [playingAnim, setPlayingAnim] = useState<boolean>(true);
  const [previewOnGrass, setPreviewOnGrass] = useState<boolean>(false);
  const [previewTime, setPreviewTime] = useState<number>(0);
  const [notice, setNotice] = useState<string | null>(null);

  // Export confirmation ("Vẽ xong chưa?") + exported modal state
  const [confirmExportOpen, setConfirmExportOpen] = useState<boolean>(false);
  const [exportedModal, setExportedModal] = useState<{
    html: string;
    counts: ReturnType<typeof summarizeDrawnSprites>['counts'];
  } | null>(null);
  const [loadRev, setLoadRev] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const htmlInputRef = useRef<HTMLInputElement | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const drawingRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    startX: number;
    startY: number;
    snapshot: ImageData | null;
  }>({ active: false, lastX: 0, lastY: 0, startX: 0, startY: 0, snapshot: null });

  // Merge built-in 10 presets with any user-created custom characters
  const allTargets = useMemo<SpritePresetDef[]>(() => {
    const presetIds = new Set(SPRITE_PRESETS.map((p) => p.id));
    const extras: SpritePresetDef[] = Object.values(savedMap)
      .filter((p) => !presetIds.has(p.id))
      .map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        targetKey: 'custom',
      }));
    return [...SPRITE_PRESETS, ...extras];
  }, [savedMap]);

  const currentPreset = useMemo(
    () => allTargets.find((t) => t.id === selectedId) ?? SPRITE_PRESETS[0],
    [allTargets, selectedId],
  );

  // Load selected sprite into active editor state
  const selectTarget = useCallback(
    (id: string, sourceMap?: Record<string, SpriteProject>) => {
      const map = sourceMap ?? savedMap;
      const preset = SPRITE_PRESETS.find((p) => p.id === id);
      const existing = map[id];
      setSelectedId(id);
      undoStackRef.current = [];

      if (existing) {
        setProjName(existing.name);
        setProjCat(existing.category);
        setFps(existing.fps);
        setUseInGame(existing.useInGame);
        setFrames(existing.frames.length > 0 ? [...existing.frames] : ['']);
        setActiveFrameIdx(0);
      } else if (preset) {
        setProjName(preset.name);
        setProjCat(preset.category);
        setFps(6);
        setUseInGame(true);
        setFrames(['']);
        setActiveFrameIdx(0);
      }
      setLoadRev((r) => r + 1);
    },
    [savedMap],
  );

  // Initialize first target on mount
  useEffect(() => {
    selectTarget(SPRITE_PRESETS[0].id, savedMap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Paint active frame dataURL onto the interactive canvas whenever selectedId, activeFrameIdx, or loadRev changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    undoStackRef.current = [];

    const src = frames[activeFrameIdx];
    if (!src || src.length < 32) return;

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isPixelArt = src.startsWith('data:image/png') && img.width <= 96 && img.height <= 96;
      ctx.imageSmoothingEnabled = !isPixelArt;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
    // We intentionally only reload canvas pixels when switching frame/project, not on every stroke state update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, activeFrameIdx, loadRev]);

  // Animation preview clock
  useEffect(() => {
    if (!playingAnim) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setPreviewTime((t) => (t + dt) % 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playingAnim]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(t);
  }, [notice]);

  /** Captures current canvas pixels into frames[activeFrameIdx] */
  const syncCanvasToFrames = useCallback(
    (overrideIdx?: number): string[] => {
      const canvas = canvasRef.current;
      const idx = overrideIdx ?? activeFrameIdx;
      if (!canvas) return frames;
      const hasInk = canvasHasVisiblePixels(canvas);
      const dataUrl = hasInk ? canvas.toDataURL('image/png') : '';
      const next = [...frames];
      next[idx] = dataUrl;
      setFrames(next);
      return next;
    },
    [activeFrameIdx, frames],
  );

  const pushUndo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    undoStackRef.current = [...undoStackRef.current.slice(-23), snap];
  }, []);

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || undoStackRef.current.length === 0) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    ctx.putImageData(prev, 0, 0);
    syncCanvasToFrames();
  };

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    return { x, y };
  };

  const drawSegment = (
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    isErase: boolean,
  ) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    if (isErase) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.strokeStyle = color;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    const { x, y } = getCanvasPoint(e);

    if (tool === 'eyedropper') {
      const px = ctx.getImageData(
        Math.max(0, Math.min(canvas.width - 1, Math.floor(x))),
        Math.max(0, Math.min(canvas.height - 1, Math.floor(y))),
        1,
        1,
      ).data;
      if (px[3] > 20) {
        setColor(rgbaToHex(px[0], px[1], px[2]));
        setTool('brush');
      }
      return;
    }

    pushUndo();

    if (tool === 'fill') {
      floodFillCanvas(ctx, x, y, hexToRgba(color));
      syncCanvasToFrames();
      return;
    }

    const snap =
      tool === 'line' || tool === 'rect' || tool === 'circle'
        ? ctx.getImageData(0, 0, canvas.width, canvas.height)
        : null;

    drawingRef.current = {
      active: true,
      lastX: x,
      lastY: y,
      startX: x,
      startY: y,
      snapshot: snap,
    };

    if (tool === 'brush' || tool === 'eraser') {
      drawSegment(ctx, x, y, x + 0.01, y + 0.01, tool === 'eraser');
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const st = drawingRef.current;
    if (!st.active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const { x, y } = getCanvasPoint(e);

    if (tool === 'brush' || tool === 'eraser') {
      drawSegment(ctx, st.lastX, st.lastY, x, y, tool === 'eraser');
      st.lastX = x;
      st.lastY = y;
      return;
    }

    if (st.snapshot) {
      ctx.putImageData(st.snapshot, 0, 0);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(st.startX, st.startY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else if (tool === 'rect') {
        ctx.strokeRect(
          Math.min(st.startX, x),
          Math.min(st.startY, y),
          Math.abs(x - st.startX),
          Math.abs(y - st.startY),
        );
      } else if (tool === 'circle') {
        const rx = Math.abs(x - st.startX) / 2;
        const ry = Math.abs(y - st.startY) / 2;
        const cx = (st.startX + x) / 2;
        const cy = (st.startY + y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current.active) return;
    drawingRef.current.active = false;
    drawingRef.current.snapshot = null;
    syncCanvasToFrames();
  };

  const handleClearFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushUndo();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    syncCanvasToFrames();
  };

  const handleFlipFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushUndo();
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = canvas.height;
    const tctx = tmp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(canvas, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
    syncCanvasToFrames();
  };

  const handleStripWhiteBg = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    pushUndo();
    stripWhiteOuterBackground(ctx, canvas.width, canvas.height);
    syncCanvasToFrames();
    setNotice('Đã tách nền trắng thành trong suốt!');
  };

  const drawImageFitToCanvas = (src: string, stripBg = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pushUndo();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pad = 12;
      const maxDim = canvas.width - pad * 2;
      const scale = Math.min(maxDim / img.width, maxDim / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      if (stripBg) {
        stripWhiteOuterBackground(ctx, canvas.width, canvas.height);
      }
      syncCanvasToFrames();
    };
    img.src = src;
  };

  const handleImportAiImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        drawImageFitToCanvas(reader.result, true);
        setNotice('Đã nạp ảnh vào khung hoạt ảnh!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadGameSample = () => {
    if (!currentPreset.sampleSrc) return;
    drawImageFitToCanvas(currentPreset.sampleSrc, false);
    setNotice('Đã lấy mẫu gốc để bạn vẽ sửa / thêm khung!');
  };

  const handleImportHtmlPack = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const imported = parseSpritesFromHtml(reader.result);
      if (imported.length === 0) {
        setNotice('Không tìm thấy dữ liệu nhân vật hợp lệ trong file HTML.');
        return;
      }
      for (const proj of imported) {
        saveSpriteProject(proj);
      }
      const freshMap = loadAllSpriteProjects();
      setSavedMap(freshMap);
      onSpritesChanged();
      selectTarget(imported[0].id, freshMap);
      setNotice(`Đã nạp ${imported.length} mẫu từ file HTML vào game!`);
    };
    reader.readAsText(file);
  };

  // Frame management
  const handleSelectFrame = (idx: number) => {
    syncCanvasToFrames();
    setActiveFrameIdx(idx);
  };

  const handleAddBlankFrame = () => {
    const committed = syncCanvasToFrames();
    const next = [...committed, ''];
    setFrames(next);
    setActiveFrameIdx(next.length - 1);
  };

  const handleDuplicateFrame = () => {
    const committed = syncCanvasToFrames();
    const cur = committed[activeFrameIdx] ?? '';
    const next = [...committed];
    next.splice(activeFrameIdx + 1, 0, cur);
    setFrames(next);
    setActiveFrameIdx(activeFrameIdx + 1);
  };

  const handleDeleteFrame = () => {
    if (frames.length <= 1) {
      handleClearFrame();
      return;
    }
    const committed = syncCanvasToFrames();
    const next = committed.filter((_, idx) => idx !== activeFrameIdx);
    setFrames(next);
    setActiveFrameIdx(Math.max(0, activeFrameIdx - 1));
  };

  const handleAddCustomCharacter = () => {
    const id = `custom_${Date.now()}`;
    const newProj: SpriteProject = {
      id,
      name: `Nhân vật mới ${Object.keys(savedMap).length + 1}`,
      category: 'character',
      targetKey: 'custom',
      fps: 6,
      frames: [''],
      useInGame: false,
      updatedAt: Date.now(),
    };
    setSelectedId(id);
    setProjName(newProj.name);
    setProjCat(newProj.category);
    setFps(6);
    setUseInGame(false);
    setFrames(['']);
    setActiveFrameIdx(0);
    setNotice('Đã tạo ô nhân vật mới — hãy vẽ và bấm Lưu!');
  };

  const persistCurrentProject = useCallback((): Record<string, SpriteProject> => {
    const committed = syncCanvasToFrames();
    const cleanFrames = committed.filter((f) => f && f.length > 32);

    const project: SpriteProject = {
      id: selectedId,
      name: projName.trim() || currentPreset.name,
      category: projCat,
      targetKey: currentPreset.targetKey,
      fps,
      frames: cleanFrames,
      useInGame,
      updatedAt: Date.now(),
    };

    if (cleanFrames.length > 0) {
      saveSpriteProject(project);
    } else {
      deleteSpriteProject(selectedId);
    }

    const freshMap = loadAllSpriteProjects();
    setSavedMap(freshMap);
    onSpritesChanged();
    return freshMap;
  }, [
    currentPreset.name,
    currentPreset.targetKey,
    fps,
    onSpritesChanged,
    projCat,
    projName,
    selectedId,
    syncCanvasToFrames,
    useInGame,
  ]);

  const handleSaveProject = () => {
    const freshMap = persistCurrentProject();
    if (freshMap[selectedId]) {
      setNotice(`Đã lưu "${projName}" (${freshMap[selectedId].frames.length} khung)!`);
    } else {
      setNotice('Khung đang trống nên chưa lưu tác phẩm nào.');
    }
  };

  const handleResetBuiltIn = () => {
    deleteSpriteProject(selectedId);
    const freshMap = loadAllSpriteProjects();
    setSavedMap(freshMap);
    onSpritesChanged();
    setFrames(['']);
    setActiveFrameIdx(0);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setNotice('Đã khôi phục mặc định trong game.');
  };

  const handleOpenExportAsk = () => {
    persistCurrentProject();
    setConfirmExportOpen(true);
  };

  const drawnSummary = useMemo(
    () => summarizeDrawnSprites(Object.values(savedMap)),
    [savedMap],
  );

  const handleConfirmExportHtml = () => {
    const freshMap = persistCurrentProject();
    const { items, counts } = summarizeDrawnSprites(Object.values(freshMap));
    const html = generateSpritesExportHtml(items);
    triggerHtmlDownload(html, EXPORT_HTML_FILENAME);
    setConfirmExportOpen(false);
    setExportedModal({ html, counts });
  };

  // Animated preview frame selection
  const nonEmptyFrames = useMemo(
    () => frames.filter((f) => f && f.length > 32),
    [frames],
  );
  const animIdx = resolveAnimatedFrameIndex(previewTime, nonEmptyFrames.length, fps);
  const previewSrc = nonEmptyFrames[animIdx] ?? '';
  const prevOnionSrc = activeFrameIdx > 0 ? frames[activeFrameIdx - 1] : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xưởng vẽ nhân vật, tháp, quái và hoạt ảnh"
      className="fixed inset-0 z-40 flex flex-col bg-[#f5efe4] text-[#2a221d]"
    >
      {/* Top Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2a221d] bg-[#fffaf0] px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              persistCurrentProject();
              onClose();
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#ede4d3] px-2.5 text-xs font-extrabold hover:bg-[#e2d6be] whitespace-nowrap"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Về game</span>
          </button>
          <div>
            <h2 className="font-display text-sm font-extrabold leading-tight sm:text-base">
              Xưởng Vẽ Nhân Vật · Tháp · Quái & Hoạt Ảnh
            </h2>
            <p className="text-[11px] font-semibold text-[#6c5b50]">
              Đã vẽ: {drawnSummary.counts.total} mẫu ({drawnSummary.counts.characters} nhân vật · {drawnSummary.counts.towers} tháp · {drawnSummary.counts.enemies} quái)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {notice ? (
            <span className="inline-flex h-9 items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#dcfce7] px-2.5 text-xs font-extrabold text-[#166534]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{notice}</span>
            </span>
          ) : null}

          <button
            type="button"
            onClick={handleSaveProject}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#facc15] px-3 text-xs font-extrabold shadow-[0_2px_0_#2a221d] hover:brightness-105 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lưu mẫu</span>
          </button>

          <button
            type="button"
            onClick={handleOpenExportAsk}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#22c55e] px-3 text-xs font-extrabold text-[#142a1a] shadow-[0_2px_0_#2a221d] hover:brightness-105 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xuất HTML ({drawnSummary.counts.total})</span>
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-2.5 lg:flex-row lg:overflow-hidden lg:p-3">
        {/* Left Sidebar: Target Categories (Characters, Towers, Enemies + Custom) */}
        <aside className="flex w-full shrink-0 flex-col gap-2 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-2.5 shadow-[0_3px_0_#2a221d] lg:w-64 lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold">Chọn đối tượng vẽ</span>
            <button
              type="button"
              onClick={handleAddCustomCharacter}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#fef08a] px-2 text-[11px] font-extrabold hover:brightness-95 whitespace-nowrap"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Thêm mới</span>
            </button>
          </div>

          {(['character', 'tower', 'enemy'] as const).map((cat) => {
            const list = allTargets.filter((t) => t.category === cat);
            return (
              <div key={cat}>
                <div className="mb-1 text-[10.5px] font-extrabold text-[#6c5b50]">
                  {CATEGORY_LABELS[cat]} ({list.length})
                </div>
                <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
                  {list.map((item) => {
                    const saved = savedMap[item.id];
                    const active = item.id === selectedId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          persistCurrentProject();
                          selectTarget(item.id);
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl border-2 px-2 py-1.5 text-left text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a]'
                            : 'border-[#dfd3be] bg-[#f4ecde] text-[#2a221d] hover:border-[#2a221d]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          {saved?.frames[0] ? (
                            <img
                              src={saved.frames[0]}
                              alt={item.name}
                              className="h-6 w-6 shrink-0 rounded border border-black/15 bg-white/70 object-contain"
                            />
                          ) : item.sampleSrc ? (
                            <img
                              src={item.sampleSrc}
                              alt={item.name}
                              className="h-6 w-6 shrink-0 rounded opacity-70 object-contain"
                            />
                          ) : (
                            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{saved?.name ?? item.name}</span>
                        </div>
                        {saved ? (
                          <span
                            className={`shrink-0 rounded px-1 py-0.5 font-mono text-[10px] font-extrabold ${
                              active ? 'bg-[#22c55e] text-[#142a1a]' : 'bg-[#dcfce7] text-[#166534]'
                            }`}
                          >
                            {saved.frames.length}f
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        {/* Center Workspace: Paint Tools + Interactive Canvas + Frame Strip */}
        <section className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-2.5 shadow-[0_3px_0_#2a221d] lg:overflow-y-auto">
          {/* Project name & AI image import bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5dac6] pb-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                aria-label="Tên nhân vật hoặc tháp"
                className="h-8 w-40 rounded-lg border-2 border-[#2a221d] bg-white px-2 text-xs font-extrabold text-[#2a221d]"
              />
              {currentPreset.targetKey === 'custom' ? (
                <select
                  value={projCat}
                  onChange={(e) => setProjCat(e.target.value as SpriteCategory)}
                  aria-label="Phân loại"
                  className="h-8 rounded-lg border-2 border-[#2a221d] bg-[#f4ecde] px-2 text-xs font-bold"
                >
                  <option value="character">Nhân vật</option>
                  <option value="tower">Tháp</option>
                  <option value="enemy">Quái vật</option>
                </select>
              ) : (
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#2a221d] bg-[#f4ecde] px-2 text-[11px] font-extrabold">
                  <input
                    type="checkbox"
                    checked={useInGame}
                    onChange={(e) => setUseInGame(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#2a221d]"
                  />
                  <span>Dùng thay trong game</span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImportAiImage}
                className="hidden"
              />
              <input
                ref={htmlInputRef}
                type="file"
                accept=".html,text/html"
                onChange={handleImportHtmlPack}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border-2 border-[#2a221d] bg-[#dbeafe] px-2.5 text-[11px] font-extrabold text-[#1e3a8a] hover:brightness-95 whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nạp ảnh AI / PNG</span>
              </button>
              <button
                type="button"
                onClick={() => htmlInputRef.current?.click()}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#dcfce7] px-2 text-[11px] font-extrabold text-[#166534] hover:brightness-95 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nạp HTML</span>
              </button>
              <button
                type="button"
                onClick={handleStripWhiteBg}
                title="Tự động xoá nền trắng quanh ảnh vừa nạp"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f4ecde] px-2 text-[11px] font-bold hover:bg-[#ede4d3] whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tách nền trắng</span>
              </button>
              {currentPreset.sampleSrc ? (
                <button
                  type="button"
                  onClick={handleLoadGameSample}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f4ecde] px-2 text-[11px] font-bold hover:bg-[#ede4d3] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lấy mẫu game</span>
                </button>
              ) : null}
              {savedMap[selectedId] ? (
                <button
                  type="button"
                  onClick={handleResetBuiltIn}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#fee2e2] px-2 text-[11px] font-bold text-[#991b1b] hover:brightness-95 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Bỏ mẫu vẽ</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Drawing Canvas + Palette Column */}
          <div className="flex flex-1 flex-col items-center justify-center gap-3 md:flex-row">
            {/* Tool & Color Column */}
            <div className="flex w-full flex-col gap-2 md:w-56">
              {/* Tool buttons */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'brush', label: 'Cọ vẽ', icon: Paintbrush },
                    { id: 'eraser', label: 'Tẩy', icon: Eraser },
                    { id: 'fill', label: 'Đổ màu', icon: PaintBucket },
                    { id: 'eyedropper', label: 'Hút màu', icon: Pipette },
                    { id: 'line', label: 'Thẳng', icon: Minus },
                    { id: 'rect', label: 'Vuông', icon: Square },
                    { id: 'circle', label: 'Tròn', icon: Circle },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = tool === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTool(id)}
                      aria-label={label}
                      title={label}
                      className={`flex h-9 cursor-pointer flex-col items-center justify-center rounded-lg border-2 text-[10px] font-extrabold ${
                        active
                          ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a]'
                          : 'border-[#d4c7b0] bg-[#f4ecde] text-[#2a221d] hover:border-[#2a221d]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleUndo}
                  aria-label="Hoàn tác nét vẽ"
                  title="Hoàn tác"
                  className="flex h-9 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-[#d4c7b0] bg-[#f4ecde] text-[#2a221d] hover:border-[#2a221d]"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Brush size */}
              <div className="flex items-center justify-between gap-1 rounded-xl border border-[#d4c7b0] bg-[#f4ecde] p-1.5">
                <span className="text-[11px] font-extrabold text-[#5b4c42]">Cỡ nét</span>
                <div className="flex items-center gap-1">
                  {BRUSH_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setBrushSize(sz)}
                      aria-label={`Cỡ nét ${sz}px`}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border text-[10px] font-mono font-extrabold ${
                        brushSize === sz
                          ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a]'
                          : 'border-[#cbbda7] bg-white text-[#2a221d]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Color Palette + Free Color Picker */}
              <div className="rounded-xl border border-[#d4c7b0] bg-[#f4ecde] p-2">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#5b4c42]">Bảng màu đầy đủ</span>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-extrabold">
                    <span>Tự chọn</span>
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => {
                        setColor(e.target.value);
                        if (tool === 'eraser') setTool('brush');
                      }}
                      aria-label="Chọn màu tự do"
                      className="h-6 w-7 cursor-pointer rounded border border-[#2a221d] bg-transparent p-0"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {COLOR_PALETTE.map((swatch) => {
                    const active = color.toLowerCase() === swatch.toLowerCase() && tool !== 'eraser';
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => {
                          setColor(swatch);
                          if (tool === 'eraser') setTool('brush');
                        }}
                        aria-label={`Màu ${swatch}`}
                        style={{ backgroundColor: swatch }}
                        className={`h-6 w-full cursor-pointer rounded-md border transition-transform ${
                          active
                            ? 'scale-110 border-2 border-[#2a221d] ring-2 ring-[#facc15]'
                            : 'border-[#2a221d]/40 hover:scale-105'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Quick canvas transforms */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleFlipFrame}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#2a221d] bg-[#f4ecde] text-[11px] font-bold hover:bg-[#ede4d3]"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lật ngang</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearFrame}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#2a221d] bg-[#fee2e2] text-[11px] font-bold text-[#991b1b] hover:brightness-95"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xoá khung</span>
                </button>
              </div>
            </div>

            {/* Crisp Interactive Drawing Canvas with Onion-Skin Layer */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className="relative h-[290px] w-[290px] overflow-hidden rounded-2xl border-2 border-[#2a221d] shadow-[0_4px_0_#2a221d] sm:h-[360px] sm:w-[360px]"
                style={{
                  backgroundImage:
                    'repeating-conic-gradient(#e7decb 0% 25%, #f8f3e8 0% 50%)',
                  backgroundSize: '20px 20px',
                }}
              >
                {onionSkin && prevOnionSrc ? (
                  <img
                    src={prevOnionSrc}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-30"
                  />
                ) : null}
                <canvas
                  ref={canvasRef}
                  width={SPRITE_CANVAS_SIZE}
                  height={SPRITE_CANVAS_SIZE}
                  data-testid="sprite-draw-canvas"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="relative z-10 h-full w-full cursor-crosshair touch-none"
                />
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold text-[#5b4c42]">
                <span>Khung {activeFrameIdx + 1}/{frames.length}</span>
                <button
                  type="button"
                  onClick={() => setOnionSkin((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${
                    onionSkin
                      ? 'border-[#2a221d] bg-[#fef08a] text-[#2a221d]'
                      : 'border-[#cbbda7] bg-[#f4ecde] text-[#5b4c42]'
                  }`}
                >
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  <span>Bóng mờ khung trước</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Animation Frame Timeline */}
          <div className="border-t border-[#e5dac6] pt-2">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-extrabold">Các khung hoạt ảnh ({frames.length})</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleAddBlankFrame}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#dcfce7] px-2 text-[11px] font-extrabold text-[#166534] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Khung mới</span>
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateFrame}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#fef08a] px-2 text-[11px] font-extrabold whitespace-nowrap"
                >
                  <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Nhân bản khung</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteFrame}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#fee2e2] px-2 text-[11px] font-extrabold text-[#991b1b] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xoá</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {frames.map((src, idx) => {
                const active = idx === activeFrameIdx;
                return (
                  <button
                    key={`frame-${idx}`}
                    type="button"
                    onClick={() => handleSelectFrame(idx)}
                    className={`flex h-16 w-16 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 p-1 ${
                      active
                        ? 'border-[#2a221d] bg-[#fef08a] shadow-[0_2px_0_#2a221d]'
                        : 'border-[#d4c7b0] bg-[#f4ecde] hover:border-[#2a221d]'
                    }`}
                  >
                    {src && src.length > 32 ? (
                      <img src={src} alt={`Khung ${idx + 1}`} className="h-10 w-10 object-contain" />
                    ) : (
                      <span className="text-[10px] font-bold text-[#8a796b]">Trống</span>
                    )}
                    <span className="mt-0.5 font-mono text-[9.5px] font-extrabold">{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Panel: Live Animation Preview Player */}
        <aside className="flex w-full shrink-0 flex-col gap-2.5 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-3 shadow-[0_3px_0_#2a221d] lg:w-64">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold">Xem trước hoạt ảnh</span>
            <button
              type="button"
              onClick={() => setPreviewOnGrass((v) => !v)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f4ecde] px-2 text-[10.5px] font-bold"
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>{previewOnGrass ? 'Nền cỏ' : 'Nền ô'}</span>
            </button>
          </div>

          <div
            className="flex h-44 w-full items-center justify-center rounded-2xl border-2 border-[#2a221d]"
            style={
              previewOnGrass
                ? { background: 'radial-gradient(circle at 50% 60%, #74aa46 0%, #4d7c2b 100%)' }
                : {
                    backgroundImage: 'repeating-conic-gradient(#e7decb 0% 25%, #f8f3e8 0% 50%)',
                    backgroundSize: '18px 18px',
                  }
            }
          >
            {previewSrc ? (
              <img
                src={previewSrc}
                alt="Xem trước chuyển động"
                className="h-32 w-32 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.28)]"
              />
            ) : (
              <span className="px-4 text-center text-xs font-bold text-[#6c5b50]">
                Hãy vẽ hoặc nạp ảnh để xem chuyển động tại đây
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPlayingAnim((v) => !v)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border-2 border-[#2a221d] bg-[#f4ecde] px-2.5 text-xs font-extrabold"
            >
              {playingAnim ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playingAnim ? 'Dừng' : 'Chạy'}</span>
            </button>
            <div className="flex items-center gap-0.5 rounded-lg bg-[#ede4d3] p-0.5">
              {FPS_OPTIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFps(f)}
                  className={`cursor-pointer rounded px-1.5 py-1 font-mono text-[10.5px] font-extrabold ${
                    fps === f ? 'bg-[#2a221d] text-[#fef08a]' : 'text-[#5b4c42]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto rounded-xl border border-[#d4c7b0] bg-[#f4ecde] p-2.5 text-[11px] font-semibold leading-relaxed text-[#4b3d33]">
            <div>• Vẽ từng khung hoạt ảnh rồi bấm <b>Nhân bản khung</b> để sửa tư thế tiếp theo.</div>
            <div>• Hoặc bấm <b>Nạp ảnh AI / PNG</b> để đưa ảnh do AI vẽ vào, tách nền trắng và chạy trực tiếp trong game.</div>
          </div>
        </aside>
      </div>

      {/* Step 1: Confirmation Prompt ("Bạn đã vẽ xong chưa?") before exporting HTML */}
      {confirmExportOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3"
          onClick={() => setConfirmExportOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hỏi xác nhận đã vẽ xong chưa"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-5 text-[#2a221d] shadow-[0_6px_0_#2a221d]"
          >
            <h3 className="font-display text-lg font-extrabold leading-tight">
              Bạn đã vẽ xong chưa?
            </h3>
            <p className="mt-1 text-xs font-semibold text-[#5b4c42]">
              Hệ thống sẽ xuất ra đúng số lượng nhân vật, tháp và quái bạn đã vẽ thành 1 file HTML.
            </p>

            <div className="mt-3 rounded-xl border border-[#d4c7b0] bg-[#f4ecde] p-3 text-xs">
              <div className="font-extrabold">
                Tổng cộng đã vẽ: {drawnSummary.counts.total} mẫu ({drawnSummary.counts.totalFrames} khung hoạt ảnh)
              </div>
              <div className="mt-1 font-semibold text-[#5b4c42]">
                Nhân vật: {drawnSummary.counts.characters} · Tháp: {drawnSummary.counts.towers} · Quái vật: {drawnSummary.counts.enemies}
              </div>

              {drawnSummary.items.length > 0 ? (
                <div className="mt-2.5 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                  {drawnSummary.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-1.5 rounded-lg border border-[#cbbda7] bg-white px-2 py-1 text-[11px] font-bold"
                    >
                      <img
                        src={item.frames[0]}
                        alt={item.name}
                        className="h-6 w-6 object-contain"
                      />
                      <span>{item.name}</span>
                      <span className="font-mono text-[10px] text-[#6c5b50]">({item.frames.length}f)</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 font-bold text-[#b91c1c]">
                  Bạn chưa vẽ mẫu nào trên khung vẽ — hãy vẽ ít nhất 1 nhân vật, tháp hoặc quái trước nhé!
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExportOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-xl border-2 border-[#2a221d] bg-[#ede4d3] px-3 text-xs font-extrabold"
              >
                Chưa, vẽ tiếp
              </button>
              <button
                type="button"
                disabled={drawnSummary.counts.total === 0}
                onClick={handleConfirmExportHtml}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#22c55e] px-3 text-xs font-extrabold text-[#142a1a] shadow-[0_2px_0_#2a221d] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vẽ xong rồi, xuất HTML</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Step 2: Export Complete Modal */}
      {exportedModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3"
          onClick={() => setExportedModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Đã xuất file HTML nhân vật đã vẽ"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-5 text-[#2a221d] shadow-[0_6px_0_#2a221d]"
          >
            <h3 className="font-display text-lg font-extrabold">
              Đã xuất {exportedModal.counts.total} mẫu vào HTML!
            </h3>
            <p className="mt-1 text-xs font-semibold text-[#5b4c42]">
              File <b>{EXPORT_HTML_FILENAME}</b> chứa đầy đủ {exportedModal.counts.characters} nhân vật, {exportedModal.counts.towers} tháp và {exportedModal.counts.enemies} quái vật ({exportedModal.counts.totalFrames} khung hoạt ảnh).
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => triggerHtmlDownload(exportedModal.html, EXPORT_HTML_FILENAME)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#22c55e] px-3 text-xs font-extrabold text-[#142a1a] shadow-[0_2px_0_#2a221d]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tải lại HTML</span>
              </button>
              <button
                type="button"
                onClick={() => setExportedModal(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-xl border-2 border-[#2a221d] bg-[#ede4d3] px-3 text-xs font-extrabold"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
