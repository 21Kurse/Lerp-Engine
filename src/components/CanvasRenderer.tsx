import { useRef, useEffect, useState } from 'react';
import type { Vector2D, Matrix2x2, Viewport, ComputedResult, EigenPair, ComplexEigenPair } from '../types/index';
import type { RenderState, CanvasTheme } from '../lib/renderer/types';
import type { SVDResult2x2 } from '../lib/math/svd';
import { worldToCanvas, canvasToWorld, zoomToward } from '../lib/math/viewport';
import {
  drawGrid,
  drawAxes,
  drawTransformedGrid,
  drawBasisVectors,
  drawEigenvectors,
  drawVectors,
  drawTooltips,
  drawDeterminant,
  drawSpanShading,
  drawGramSchmidt,
  drawSVD,
  drawKernelImage,
  drawLeastSquares,
  drawProjectionSnapper,
} from '../lib/renderer/layers';

// ── Props ────────────────────────────────────────────────────────

interface CanvasRendererProps {
  vectors: Vector2D[];
  matrices: Matrix2x2[];
  activeMatrixId: string | null;
  viewport: Viewport;
  computedResults: ComputedResult[];
  onPointerInteraction: (type: 'drag' | 'pan', data: any) => void;
  onHoverChange: (vectorId: string | null) => void;
  canvasTheme?: CanvasTheme;
  visualizerStates?: Record<string, boolean>;
  eigenResult?: { real: EigenPair[]; complex: ComplexEigenPair[] } | null;
  gramSchmidtBasis?: Array<{ x: number; y: number }>;
  svdResult?: SVDResult2x2 | null;
}

// ── Hit-testing helper ───────────────────────────────────────────

const HIT_RADIUS = 12; // px in canvas space

function findVectorUnderMouse(
  vectors: Vector2D[],
  mouseX: number,
  mouseY: number,
  viewport: Viewport
): string | null {
  for (let i = vectors.length - 1; i >= 0; i--) {
    const headC = worldToCanvas({ x: vectors[i].x, y: vectors[i].y }, viewport);
    const dx = mouseX - headC.x;
    const dy = mouseY - headC.y;
    if (dx * dx + dy * dy <= HIT_RADIUS * HIT_RADIUS) {
      return vectors[i].id;
    }
  }
  return null;
}

// ── Component ────────────────────────────────────────────────────

export default function CanvasRenderer({
  vectors,
  matrices,
  activeMatrixId,
  viewport,
  computedResults,
  onPointerInteraction,
  onHoverChange,
  canvasTheme,
  visualizerStates = {},
  eigenResult,
  gramSchmidtBasis,
  svdResult,
}: CanvasRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Mutable state in refs to avoid stale closures in event handlers & rAF
  const viewportRef = useRef<Viewport>(viewport);
  const vectorsRef = useRef<Vector2D[]>(vectors);
  const matricesRef = useRef<Matrix2x2[]>(matrices);
  const activeMatrixIdRef = useRef<string | null>(activeMatrixId);
  const computedResultsRef = useRef<ComputedResult[]>(computedResults);
  const canvasThemeRef = useRef<CanvasTheme | undefined>(canvasTheme);
  const visualizerStatesRef = useRef<Record<string, boolean>>(visualizerStates);
  const eigenResultRef = useRef(eigenResult);
  const gramSchmidtBasisRef = useRef(gramSchmidtBasis);
  const svdResultRef = useRef(svdResult);

  // Interaction state refs
  const draggingVectorIdRef = useRef<string | null>(null);
  const isPanningRef = useRef<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panViewportStartRef = useRef<Viewport>({ originX: 0, originY: 0, scale: 1 });

  // Render loop refs
  const rAFRef = useRef<number>(0);
  const dirtyRef = useRef<boolean>(false);

  // Canvas dimensions (in actual pixels, not CSS px)
  const canvasWidthRef = useRef<number>(0);
  const canvasHeightRef = useRef<number>(0);

  // Sync React props to refs so render loop and handlers always read fresh data
  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    vectorsRef.current = vectors;
  }, [vectors]);

  useEffect(() => {
    matricesRef.current = matrices;
  }, [matrices]);

  useEffect(() => {
    activeMatrixIdRef.current = activeMatrixId;
  }, [activeMatrixId]);

  useEffect(() => {
    computedResultsRef.current = computedResults;
  }, [computedResults]);

  useEffect(() => {
    canvasThemeRef.current = canvasTheme;
  }, [canvasTheme]);

  useEffect(() => {
    visualizerStatesRef.current = visualizerStates;
  }, [visualizerStates]);

  useEffect(() => {
    eigenResultRef.current = eigenResult;
  }, [eigenResult]);
  useEffect(() => {
    gramSchmidtBasisRef.current = gramSchmidtBasis;
  }, [gramSchmidtBasis]);
  useEffect(() => {
    svdResultRef.current = svdResult;
  }, [svdResult]);

  // ── ResizeObserver: set canvas size on container resize ────────

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rect = entry.contentRect;
        const dpr = window.devicePixelRatio ?? 1;

        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;

        canvasWidthRef.current = canvas.width;
        canvasHeightRef.current = canvas.height;

        // If this is the first size, initialize viewport to center on canvas
        if (viewportRef.current.originX === 0 && viewportRef.current.originY === 0) {
          const newVp: Viewport = {
            originX: canvas.width / 2,
            originY: canvas.height / 2,
            scale: viewportRef.current.scale || 60,
          };
          viewportRef.current = newVp;
        }

        markDirty();
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // ── Render loop ────────────────────────────────────────────────

  function markDirty(): void {
    if (!dirtyRef.current) {
      dirtyRef.current = true;
      rAFRef.current = requestAnimationFrame(renderFrame);
    }
  }

  function renderFrame(): void {
    console.log('[CanvasRenderer] renderFrame called');
    dirtyRef.current = false;

    const canvas = canvasRef.current;
    if (!canvas) { console.warn('[CanvasRenderer] no canvas ref'); return; }

    const ctx = canvas.getContext('2d');
    if (!ctx) { console.warn('[CanvasRenderer] no 2d context'); return; }

    const dpr = window.devicePixelRatio ?? 1;

    // Scale by DPR so drawing commands work in CSS-pixel units
    ctx.save();
    ctx.scale(dpr, dpr);

    const cssWidth = Math.round(canvas.width / dpr);
    const cssHeight = Math.round(canvas.height / dpr);

    const state: RenderState = {
      vectors: vectorsRef.current,
      matrices: matricesRef.current,
      activeMatrixId: activeMatrixIdRef.current,
      viewport: viewportRef.current,
      hoveredVectorId: null, // already rendered by drawTooltips via its own logic
      draggingVectorId: draggingVectorIdRef.current,
      computedResults: computedResultsRef.current,
      canvasWidth: cssWidth,
      canvasHeight: cssHeight,
      canvasTheme: canvasThemeRef.current,
      visualizerStates: visualizerStatesRef.current,
      eigenResult: eigenResultRef.current,
      gramSchmidtBasis: gramSchmidtBasisRef.current,
      svdResult: svdResultRef.current,
    };

    // Pass the current hovered vector id if we tracked it
    state.hoveredVectorId = hoveredVectorIdRef.current;

    // Clear and draw layers in order
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    // Background — use theme color
    ctx.fillStyle = canvasThemeRef.current?.canvasBg ?? '#1a1a2e';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    drawGrid(ctx, state);
    drawAxes(ctx, state);
    drawTransformedGrid(ctx, state);
    drawDeterminant(ctx, state);
    drawSpanShading(ctx, state);
    drawBasisVectors(ctx, state);
    drawEigenvectors(ctx, state);
    drawSVD(ctx, state);
    drawGramSchmidt(ctx, state);
    drawKernelImage(ctx, state);
    drawLeastSquares(ctx, state);
    drawProjectionSnapper(ctx, state);
    drawVectors(ctx, state);
    drawTooltips(ctx, state);

    ctx.restore();
  }

  // Mark dirty whenever props change (synced via refs above)
  useEffect(() => {
    markDirty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vectors, matrices, activeMatrixId, viewport, computedResults, canvasTheme, visualizerStates]);

  // Cleanup: cancel pending rAF on unmount to prevent stale renders (Strict Mode safety)
  useEffect(() => {
    return () => {
      if (rAFRef.current) {
        cancelAnimationFrame(rAFRef.current);
        rAFRef.current = 0;
      }
      dirtyRef.current = false;
    };
  }, []);

  // ── Cursor state for inline styling ────────────────────────────

  const [cursorStyle, setCursorStyle] = useState<string>('grab');

  function updateCursor(): void {
    if (isPanningRef.current) return setCursorStyle('grabbing');
    if (hoveredVectorIdRef.current) return setCursorStyle('pointer');
    setCursorStyle('grab');
  }

  // Ref to track current hovered vector id for rendering & cursor
  const hoveredVectorIdRef = useRef<string | null>(null);

  // ── Pointer event listeners via addEventListener (avoids React synthetic event type mismatch) ────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // captured as non-null by the guard above; narrow for nested function scope
    const _canvas: HTMLCanvasElement = canvas;

    function getCanvasCoords(e: WheelEvent | PointerEvent): { x: number; y: number } {
      const rect = _canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    function onPointerDown(e: PointerEvent) {
      e.preventDefault();
      const coords = getCanvasCoords(e);
      const vp = viewportRef.current;

      const hitId = findVectorUnderMouse(vectorsRef.current, coords.x, coords.y, vp);

      if (hitId) {
        draggingVectorIdRef.current = hitId;
        isPanningRef.current = false;
        onPointerInteraction('drag', { vectorId: hitId });
      } else {
        isPanningRef.current = true;
        draggingVectorIdRef.current = null;
        panStartRef.current = coords;
        panViewportStartRef.current = { ...vp };
        onPointerInteraction('pan', {});
      }

      updateCursor();
      markDirty();
    }

    function onPointerMove(e: PointerEvent) {
      e.preventDefault();
      const coords = getCanvasCoords(e);
      const vp = viewportRef.current;

      // Dragging a vector
      if (draggingVectorIdRef.current) {
        const world = canvasToWorld(coords, vp);
        onPointerInteraction('drag', {
          vectorId: draggingVectorIdRef.current,
          x: world.x,
          y: world.y,
        });
        markDirty();
      }

      // Panning
      if (isPanningRef.current) {
        const dx = coords.x - panStartRef.current.x;
        const dy = coords.y - panStartRef.current.y;

        viewportRef.current = {
          originX: panViewportStartRef.current.originX + dx,
          originY: panViewportStartRef.current.originY + dy,
          scale: panViewportStartRef.current.scale,
        };
        onPointerInteraction('pan', { viewport: viewportRef.current });
        markDirty();
      }

      // Hover detection (always check)
      const hitId = findVectorUnderMouse(vectorsRef.current, coords.x, coords.y, vp);
      if (hitId !== hoveredVectorIdRef.current) {
        hoveredVectorIdRef.current = hitId;
        onHoverChange(hitId);
        updateCursor();
        markDirty();
      }
    }

    function onPointerUp(e: PointerEvent) {
      e.preventDefault();
      const wasDragging = draggingVectorIdRef.current !== null;
      const wasPanning = isPanningRef.current;

      draggingVectorIdRef.current = null;
      isPanningRef.current = false;

      if (wasDragging || wasPanning) {
        updateCursor();
      }
    }

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const coords = getCanvasCoords(e);

      // Zoom factor: exponential for smooth zooming (5x per 100 units (reduced sensitivity) of deltaY)
      const factor = Math.exp(-e.deltaY * 0.002);
      const vp = viewportRef.current;
      const newVp = zoomToward(vp, factor, coords.x, coords.y);

      viewportRef.current = newVp;
      onPointerInteraction('pan', { type: 'zoom', viewport: newVp });
      markDirty();
    }

    _canvas.addEventListener('pointerdown', onPointerDown);
    _canvas.addEventListener('pointermove', onPointerMove);
    _canvas.addEventListener('pointerup', onPointerUp);
    _canvas.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      _canvas.removeEventListener('pointerdown', onPointerDown);
      _canvas.removeEventListener('pointermove', onPointerMove);
      _canvas.removeEventListener('pointerup', onPointerUp);
      _canvas.removeEventListener('wheel', onWheel);
    };
  }, [onPointerInteraction, onHoverChange]);

  // ── Render ─────────────────────────────────────────────────────

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      <canvas
        ref={canvasRef}
        style={{ cursor: cursorStyle, display: 'block' }}
      />
    </div>
  );
}
