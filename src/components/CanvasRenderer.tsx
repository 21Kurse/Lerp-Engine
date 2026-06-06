import { useRef, useEffect } from 'react';
import type {
  Vector2D,
  Matrix2x2,
  Viewport,
  ComputedResult,
  EigenPair,
  ComplexEigenPair,
} from '../types/index';
import type { RenderState, CanvasTheme } from '../lib/renderer/types';
import type { SVDResult2x2 } from '../lib/math/svd';
import type { LerpEngine, LerpMode, ExtraDrawable2D } from '../lib/engine/LerpEngine';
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
import { GridRenderer } from '../lib/renderer/grid/GridRenderer';

// Helper to convert Viewport to InfiniteViewport for GridRenderer removed since GridRenderer now uses raw Viewport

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
  visualizerArgs?: Record<string, string[]>;
  complexMapping?: 'none' | 'square' | 'exp' | 'invert';
  lerpEngine?: LerpEngine | null;
  lerpMode?: LerpMode;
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
    // Skip hidden vectors
    if (vectors[i].visible === false) continue;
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
  visualizerArgs = {},
  complexMapping = 'none',
  eigenResult,
  gramSchmidtBasis,
  svdResult,
  lerpEngine,
  lerpMode,
}: CanvasRendererProps) {
  const gridCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRendererRef = useRef<GridRenderer | null>(null);

  // Mutable state in refs to avoid stale closures in event handlers & rAF
  const viewportRef = useRef<Viewport>(viewport);
  const vectorsRef = useRef<Vector2D[]>(vectors);
  const matricesRef = useRef<Matrix2x2[]>(matrices);
  const activeMatrixIdRef = useRef<string | null>(activeMatrixId);
  const computedResultsRef = useRef<ComputedResult[]>(computedResults);
  const canvasThemeRef = useRef<CanvasTheme | undefined>(canvasTheme);
  const visualizerStatesRef = useRef<Record<string, boolean>>(visualizerStates);
  const visualizerArgsRef = useRef<Record<string, string[]>>(visualizerArgs);
  const eigenResultRef = useRef(eigenResult);
  const gramSchmidtBasisRef = useRef(gramSchmidtBasis);
  const svdResultRef = useRef(svdResult);
  const lerpEngineRef = useRef<LerpEngine | null | undefined>(lerpEngine);
  const onPointerInteractionRef = useRef(onPointerInteraction);

  // Interaction state refs
  const draggingVectorIdRef = useRef<string | null>(null);
  const isPanningRef = useRef<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panViewportStartRef = useRef<Viewport>({ originX: 0, originY: 0, scale: 1 });

  // Drag interpolation: smooth vector follows cursor with elastic damping
  const dragTargetRef = useRef<{ x: number; y: number } | null>(null);
  const dragSmoothedRef = useRef<{ x: number; y: number } | null>(null);
  const DRAG_SMOOTHING = 0.35;

  // Render loop refs
  const rAFRef = useRef<number>(0);
  const dirtyRef = useRef<boolean>(false);

  // Offscreen canvas for caching static layers (axes, ticks) — only redrawn on viewport/theme change
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const staticDirtyRef = useRef<boolean>(true);

  // Track last-rendered viewport/theme to skip redundant WebGL grid redraws
  const lastGridViewportRef = useRef<Viewport | null>(null);
  const lastGridThemeRef = useRef<string | undefined>(undefined);
  const lastGridMappingRef = useRef<string | null>(null);
  const lastGridTRef = useRef<number | null>(null);

  // Canvas dimensions (in actual pixels, not CSS px)
  const canvasWidthRef = useRef<number>(0);
  const canvasHeightRef = useRef<number>(0);

  // Sync React props to refs so render loop and handlers always read fresh data
  useEffect(() => {
    viewportRef.current = viewport;
    staticDirtyRef.current = true;
  }, [viewport]);

  useEffect(() => {
    vectorsRef.current = vectors;
  }, [vectors]);

  useEffect(() => {
    onPointerInteractionRef.current = onPointerInteraction;
  }, [onPointerInteraction]);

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
    staticDirtyRef.current = true;
  }, [canvasTheme]);

  useEffect(() => {
    visualizerStatesRef.current = visualizerStates;
  }, [visualizerStates]);

  useEffect(() => {
    visualizerArgsRef.current = visualizerArgs;
  }, [visualizerArgs]);

  const complexMappingRef = useRef(complexMapping);
  useEffect(() => {
    complexMappingRef.current = complexMapping;
  }, [complexMapping]);

  useEffect(() => {
    eigenResultRef.current = eigenResult;
  }, [eigenResult]);
  useEffect(() => {
    gramSchmidtBasisRef.current = gramSchmidtBasis;
  }, [gramSchmidtBasis]);
  useEffect(() => {
    svdResultRef.current = svdResult;
  }, [svdResult]);
  useEffect(() => {
    lerpEngineRef.current = lerpEngine;
    if (lerpEngine) {
      lerpEngine.onScrub = markDirty;
    }
  }, [lerpEngine]);

  // ── Cleanup GridRenderer on unmount ────────────────────────────
  useEffect(() => {
    return () => {
      gridRendererRef.current?.destroy();
      gridRendererRef.current = null;
    };
  }, []);

  // ── ResizeObserver: set canvas size on container resize ────────

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rect = entry.contentRect;
        const dpr = window.devicePixelRatio ?? 1;

        const width = Math.floor(rect.width * dpr);
        const height = Math.floor(rect.height * dpr);
        const cssWidth = `${Math.floor(rect.width)}px`;
        const cssHeight = `${Math.floor(rect.height)}px`;

        canvas.width = width;
        canvas.height = height;
        canvas.style.width = cssWidth;
        canvas.style.height = cssHeight;

        if (gridCanvasRef.current) {
          gridCanvasRef.current.width = width;
          gridCanvasRef.current.height = height;
          gridCanvasRef.current.style.width = cssWidth;
          gridCanvasRef.current.style.height = cssHeight;

          // Create GridRenderer on first resize when canvas has dimensions
          if (!gridRendererRef.current && width > 0 && height > 0) {
            gridRendererRef.current = new GridRenderer({ canvas: gridCanvasRef.current });
            gridRendererRef.current.initialize();
          }

          // Re-initialize and render grid after resize
          if (gridRendererRef.current) {
            gridRendererRef.current.initialize();

            const mappingStr = complexMappingRef.current ?? 'none';
            let mappingTypeInt = 0;
            if (mappingStr === 'square') mappingTypeInt = 1;
            else if (mappingStr === 'exp') mappingTypeInt = 2;
            else if (mappingStr === 'invert') mappingTypeInt = 3;
            const engine = lerpEngineRef.current;
            const t = engine ? engine.getT() : 1;

            gridRendererRef.current.render(viewportRef.current, mappingTypeInt, t);
          }
        }

        canvasWidthRef.current = width;
        canvasHeightRef.current = height;

        // Resize static layer offscreen canvas
        if (!staticCanvasRef.current) {
          staticCanvasRef.current = document.createElement('canvas');
          staticCtxRef.current = staticCanvasRef.current.getContext('2d');
        }
        staticCanvasRef.current.width = width;
        staticCanvasRef.current.height = height;
        staticDirtyRef.current = true;

        // If this is the first size, initialize viewport to center on canvas (in CSS pixels)
        if (viewportRef.current.originX === 0 && viewportRef.current.originY === 0) {
          const newVp: Viewport = {
            originX: rect.width / 2,
            originY: rect.height / 2,
            scale: viewportRef.current.scale || 60,
          };
          viewportRef.current = newVp;
          onPointerInteraction('pan', { viewport: newVp });
        }

        markDirty(); // Viewport changed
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
    dirtyRef.current = false;

    const canvas = canvasRef.current;
    if (!canvas) {
      console.warn('[CanvasRenderer] no canvas ref');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('[CanvasRenderer] no 2d context');
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const dpr = window.devicePixelRatio ?? 1;

    const cssWidth = Math.round(canvas.width / dpr);
    const cssHeight = Math.round(canvas.height / dpr);

    // Interpolate dragged vector position for smooth visual feedback
    if (draggingVectorIdRef.current && dragTargetRef.current && dragSmoothedRef.current) {
      const s = dragSmoothedRef.current;
      const t = dragTargetRef.current;
      dragSmoothedRef.current = {
        x: s.x + (t.x - s.x) * DRAG_SMOOTHING,
        y: s.y + (t.y - s.y) * DRAG_SMOOTHING,
      };

      // Update the ref-based render state directly so the canvas shows the
      // smoothed position without triggering a React setState re-render cascade.
      const sm = dragSmoothedRef.current;
      const dvid = draggingVectorIdRef.current;
      vectorsRef.current = vectorsRef.current.map((v) =>
        v.id === dvid ? { ...v, x: sm.x, y: sm.y } : v
      );

      // Keep requesting frames until interpolation settles
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      if (dx * dx + dy * dy > 0.001) {
        markDirty();
      }
    }

    // LerpEngine: advance animation and compute interpolated result positions
    const engine = lerpEngineRef.current;
    let lerpComputedResults: ComputedResult[] | null = null;
    let extraDrawables: ExtraDrawable2D[] = [];
    let interpolatedMatrix: Matrix2x2 | null | undefined;

    if (engine && engine.hasTarget()) {
      // Advance animation clock (handles slide phase, growth phase, and fade-out)
      const mode = engine.getMode();
      if (mode === 'animating' || mode === 'animating_slide') {
        const stillAnimating = engine.tick();
        if (stillAnimating) markDirty();
      } else if (mode === 'idle') {
        // Drive fade-out tick for tip-to-tail sliding vector cleanup
        const stillFading = engine.tick();
        if (stillFading) markDirty();
      }

      // ALWAYS compute state for the current t (makes scrubbing work)
      const t = engine.getT();
      if (t <= 1 || mode === 'animating_slide') {
        const snap = engine.compute2D();
        // Build interpolated ComputedResult array from engine output
        const meta = engine.getResultMeta2D();
        if (snap.resultCount === meta.length) {
          lerpComputedResults = meta.map((m, i) => ({
            id: m.id,
            label: m.label,
            color: m.color,
            operationType: m.operationType as any,
            vector: {
              x: snap.computedResults[i * 2],
              y: snap.computedResults[i * 2 + 1],
            },
          }));
        }

        // Fetch extra transient visuals (like the sliding Vector B)
        extraDrawables = engine.getExtraDrawables2D();

        // Extract interpolated matrix for matrix_transform animation
        // Only use engine matrix when actively animating (not idle at t=1),
        // otherwise the stale engine target would override React state
        const engineMode = engine.getMode();
        const isAnimatingMatrix =
          engineMode === 'animating' ||
          engineMode === 'manual' ||
          (engineMode === 'idle' && t < 1 - 1e-6);
        if (
          engine.getAnimationType() === 'matrix_transform' &&
          snap.matrixCount > 0 &&
          isAnimatingMatrix
        ) {
          const activeId = activeMatrixIdRef.current;
          const origMatrices = matricesRef.current;
          const origMatrix = activeId
            ? origMatrices.find((m) => m.id === activeId)
            : origMatrices[0];
          if (origMatrix) {
            const idx = engine.getActiveMatrixIndex();
            const offset = idx * 4;
            interpolatedMatrix = {
              ...origMatrix,
              a: snap.matrices[offset],
              b: snap.matrices[offset + 1],
              c: snap.matrices[offset + 2],
              d: snap.matrices[offset + 3],
            };
          }
        }
      }
    }

    const state: RenderState = {
      vectors: vectorsRef.current,
      matrices: matricesRef.current,
      activeMatrixId: activeMatrixIdRef.current,
      viewport: viewportRef.current,
      hoveredVectorId: null, // already rendered by drawTooltips via its own logic
      draggingVectorId: draggingVectorIdRef.current,
      computedResults: lerpComputedResults ?? computedResultsRef.current,
      canvasWidth: cssWidth,
      canvasHeight: cssHeight,
      canvasTheme: canvasThemeRef.current,
      visualizerStates: visualizerStatesRef.current,
      visualizerArgs: visualizerArgsRef.current,
      complexMapping: complexMappingRef.current,
      eigenResult: eigenResultRef.current,
      gramSchmidtBasis: gramSchmidtBasisRef.current,
      svdResult: svdResultRef.current,
      extraDrawables,
      interpolatedMatrix,
    };

    // Pass the current hovered vector id if we tracked it
    state.hoveredVectorId = hoveredVectorIdRef.current;

    // Render grid background using GridRenderer (WebGL) — skip if viewport/theme unchanged
    if (gridRendererRef.current) {
      const vp = viewportRef.current;
      const themeKey =
        (canvasThemeRef.current?.canvasBg ?? '') + (canvasThemeRef.current?.gridMinor ?? '');
      const vpChanged = lastGridViewportRef.current !== vp;
      const themeChanged = lastGridThemeRef.current !== themeKey;

      const mappingStr = state.complexMapping ?? 'none';
      let mappingTypeInt = 0;
      if (mappingStr === 'square') mappingTypeInt = 1;
      else if (mappingStr === 'exp') mappingTypeInt = 2;
      else if (mappingStr === 'invert') mappingTypeInt = 3;

      const engine = lerpEngineRef.current;
      const t = engine ? engine.getT() : 1;

      const mappingChanged = lastGridMappingRef.current !== mappingStr;
      const tChanged = lastGridTRef.current !== t;

      if (vpChanged || themeChanged || mappingChanged || (tChanged && mappingTypeInt > 0)) {
        gridRendererRef.current.setConfig({
          bgColor: canvasThemeRef.current?.canvasBg ?? '#1a202c',
          lineColor: canvasThemeRef.current?.gridMinor ?? '#4a5568',
        });
        gridRendererRef.current.render(vp, mappingTypeInt, t);
        lastGridViewportRef.current = vp;
        lastGridThemeRef.current = themeKey;
        lastGridMappingRef.current = mappingStr;
        lastGridTRef.current = t;
      }
    }

    // Draw static layers (axes, ticks) to offscreen canvas — only when viewport/theme changes
    // Check if static layers need redraw
    const vp = viewportRef.current;
    const themeKey =
      (canvasThemeRef.current?.canvasBg ?? '') + (canvasThemeRef.current?.gridMinor ?? '');
    const staticVpChanged = staticDirtyRef.current;
    if (staticVpChanged && staticCanvasRef.current && staticCtxRef.current) {
      const sCtx = staticCtxRef.current;
      const sCanvas = staticCanvasRef.current;
      sCtx.clearRect(0, 0, sCanvas.width, sCanvas.height);
      sCtx.save();
      sCtx.scale(dpr, dpr);
      drawAxes(sCtx, state);
      sCtx.restore();
      staticDirtyRef.current = false;
    }

    // Blit cached static layers (axes, ticks) at physical pixel resolution
    if (staticCanvasRef.current && staticCanvasRef.current.width > 0) {
      ctx.drawImage(staticCanvasRef.current, 0, 0);
    }

    // Scale by DPR so drawing commands work in CSS-pixel units
    ctx.save();
    ctx.scale(dpr, dpr);

    // Draw dynamic layers directly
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

  // Mark static canvas dirty when viewport or theme changes
  useEffect(() => {
    staticDirtyRef.current = true;
  }, [viewport, canvasTheme]);

  // Mark dirty whenever props change (synced via refs above)
  useEffect(() => {
    markDirty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    vectors,
    matrices,
    activeMatrixId,
    viewport,
    computedResults,
    canvasTheme,
    visualizerStates,
    visualizerArgs,
    lerpMode,
    complexMapping,
  ]);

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

  // ── Cursor management via direct DOM mutation (avoids React re-renders) ──

  function updateCursor(): void {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (isPanningRef.current) {
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (hoveredVectorIdRef.current) {
      canvas.style.cursor = 'pointer';
      return;
    }
    canvas.style.cursor = 'grab';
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
      markDirty(); // Viewport changed
    }

    function onPointerMove(e: PointerEvent) {
      e.preventDefault();
      const coords = getCanvasCoords(e);
      const vp = viewportRef.current;

      // Dragging a vector — store target for interpolation
      if (draggingVectorIdRef.current) {
        const world = canvasToWorld(coords, vp);
        dragTargetRef.current = { x: world.x, y: world.y };
        if (!dragSmoothedRef.current) {
          dragSmoothedRef.current = { x: world.x, y: world.y };
        }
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
        staticDirtyRef.current = true; // Viewport changed - need static redraw
        markDirty();
      }

      // Hover detection (always check)
      const hitId = findVectorUnderMouse(vectorsRef.current, coords.x, coords.y, vp);
      if (hitId !== hoveredVectorIdRef.current) {
        hoveredVectorIdRef.current = hitId;
        onHoverChange(hitId);
        updateCursor();
        markDirty(); // Only dynamic - hover doesn't affect grid/axes
      }
    }

    function onPointerUp(e: PointerEvent) {
      e.preventDefault();
      const wasDragging = draggingVectorIdRef.current !== null;
      const wasPanning = isPanningRef.current;

      if (wasDragging && dragTargetRef.current) {
        // Sync final exact coordinate on pointer up
        if (onPointerInteractionRef.current) {
          onPointerInteractionRef.current('drag', {
            vectorId: draggingVectorIdRef.current,
            x: dragTargetRef.current.x,
            y: dragTargetRef.current.y,
          });
        }
      }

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
      staticDirtyRef.current = true; // Zoom changed - need static redraw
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
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={gridCanvasRef}
        className="absolute inset-0 block w-full h-full"
        style={{ imageRendering: 'crisp-edges' }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block w-full h-full"
        style={{ cursor: 'grab' }}
      />
    </div>
  );
}
