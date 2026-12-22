import { useEffect, useRef } from 'react';
import type { HybridSpritePack } from '../character/hybridAssets';
import { createRenderBufferPool, renderHybridScene } from '../character/hybridRenderer';
import type { CharacterFramePose, CharacterPalette, StudioConfig } from '../character/types';

interface HybridStageCanvasProps {
  pack: HybridSpritePack | null;
  config: StudioConfig;
  palette: CharacterPalette;
  pose: CharacterFramePose;
  className?: string;
  includeBackdrop?: boolean;
  includeTile?: boolean;
  testId?: string;
}

/**
 * DPR-aware responsive HTML5 Canvas rendering the rigged Hybrid Pro character
 * smoothly on desktop, mobile, and inside the Reference Comparison modal.
 */
export function HybridStageCanvas({
  pack,
  config,
  palette,
  pose,
  className = 'h-full w-full block',
  includeBackdrop = true,
  includeTile = true,
  testId,
}: HybridStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poolRef = useRef(createRenderBufferPool());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !pack) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.round(rect.width * dpr);
      const ph = Math.round(rect.height * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderHybridScene(
        ctx,
        pack,
        poolRef.current,
        rect.width,
        rect.height,
        config,
        palette,
        pose,
        { includeBackdrop, includeTile },
      );
      ctx.restore();
    };

    draw();

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [pack, config, palette, pose, includeBackdrop, includeTile]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={testId}
      className={className}
      aria-label={`Nhân vật thủy mặc vẽ tay ${palette.name} với ${config.dragonCount} đầu rồng ở chế độ ${config.animation}`}
    />
  );
}
