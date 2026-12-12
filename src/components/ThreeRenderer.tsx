// ── Three.js 3D Renderer Component ────────────────────────────
// Dynamically imports Three.js (ssr: false), manages scene lifecycle,
// handles orbit controls + raycasting for hover/drag interaction.

'use client';

import { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import type { Vector3D, Matrix3x3, ComputedResult3D } from '../types/index';
import type { LerpEngine } from '../lib/engine/LerpEngine';

export interface ThreeRendererHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetCamera: () => void;
}
import { SceneManager } from '../lib/renderer/threejs-scene-manager';
import { updateScene, updateComputedResultPositions } from '../lib/renderer/threejs-scene-objects';
import { fitLine } from '../lib/math/least-squares';

// ── Props ────────────────────────────────────────────────────────

interface ThreeRendererProps {
  vectors: Vector3D[];
  matrices: Matrix3x3[];
  activeMatrixId: string | null;
  computedResults: ComputedResult3D[];
  hoveredVectorId: string | null;
  onHoverChange: (vectorId: string | null) => void;
  onDragVector?: (id: string, x: number, y: number, z: number) => void;
  canvasTheme?: any;
  visualizerStates?: Record<string, boolean>;
  visualizerArgs?: Record<string, string[]>;
  lerpEngine?: LerpEngine | null;
}

// ── Component ────────────────────────────────────────────────────

export default forwardRef<ThreeRendererHandle, ThreeRendererProps>(function ThreeRenderer(
  {
    vectors,
    matrices,
    activeMatrixId,
    computedResults,
    hoveredVectorId,
    onHoverChange,
    onDragVector,
    canvasTheme,
    visualizerStates,
    visualizerArgs,
    lerpEngine,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Mutable state in refs to avoid stale closures in rAF loop
  const vectorsRef = useRef(vectors);
  const matricesRef = useRef(matrices);
  const activeMatrixIdRef = useRef(activeMatrixId);
  const computedResultsRef = useRef(computedResults);
  const lerpEngineRef = useRef<LerpEngine | null | undefined>(lerpEngine);
  const managerRef = useRef<SceneManager | null>(null);
  const rAFRef = useRef<number>(0);
  const needsRenderRef = useRef<boolean>(true);
  const resumeCleanupRef = useRef<(() => void) | null>(null);
  const resumeAnimationRef = useRef<(() => void) | null>(null);

  // Previous state refs for delta comparison
  const prevVectorsRef = useRef<Vector3D[]>([]);
  const prevMatricesRef = useRef<Matrix3x3[]>([]);

  // Debounce ref for ResizeObserver to prevent excessive resize events
  const resizeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Three.js module refs (set on mount via dynamic import)
  const THREERef = useRef<any>(null);

  // Expose zoom controls to parent via ref
  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      managerRef.current?.zoom(1.3);
    },
    zoomOut: () => {
      managerRef.current?.zoom(1 / 1.3);
    },
    resetCamera: () => {
      managerRef.current?.resetCamera();
    },
  }));

  const canvasThemeRef = useRef(canvasTheme);
  const visualizerStatesRef = useRef(visualizerStates);
  const visualizerArgsRef = useRef(visualizerArgs);
  const hoveredVectorIdRef = useRef<string | null>(hoveredVectorId);

  // Sync props to refs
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
    visualizerArgsRef.current = visualizerArgs;
  }, [visualizerArgs]);
  useEffect(() => {
    hoveredVectorIdRef.current = hoveredVectorId;
  }, [hoveredVectorId]);
  useEffect(() => {
    lerpEngineRef.current = lerpEngine;
    if (lerpEngine) {
      lerpEngine.onScrub = () => {
        needsRenderRef.current = true;
        resumeAnimationRef.current?.();
      };
    }
  }, [lerpEngine]);

  // ── Build callback (stable reference) ────────────────────────

  const buildScene = useCallback((rebuildInfrastructure = true) => {
    const THREE = THREERef.current;
    const manager = managerRef.current;
    if (!THREE || !manager) return;

    // LerpEngine: read current interpolated positions (ticking happens in animate() loop)
    const engine = lerpEngineRef.current;
    let lerpResults: ComputedResult3D[] | null = null;
    if (engine && engine.getMode() !== 'idle') {
      const t = engine.getT();
      const snap = engine.compute3D();
      // Use engine-stored result metadata so we never depend on React state sync.
      // This avoids a race where computedResultsRef.current doesn't yet include
      // the newly added result when the first animation frames are rendering.
      const meta = engine.getResultMeta3D();
      if (snap.resultCount === meta.length) {
        lerpResults = meta.map((m, i) => ({
          id: m.id,
          label: m.label,
          color: m.color,
          operationType: m.operationType as any,
          vector: {
            x: snap.computedResults[i * 3],
            y: snap.computedResults[i * 3 + 1],
            z: snap.computedResults[i * 3 + 2],
          },
        }));
      }
      needsRenderRef.current = true;
    }

    const state = {
      vectors: vectorsRef.current,
      matrices: matricesRef.current,
      activeMatrixId: activeMatrixIdRef.current,
      hoveredVectorId: hoveredVectorIdRef.current,
      draggingVectorId: null,
      computedResults: lerpResults ?? computedResultsRef.current,
      canvasTheme: canvasThemeRef.current,
      visualizerStates: visualizerStatesRef.current,
      visualizerArgs: visualizerArgsRef.current,
    } satisfies import('../lib/renderer/types').RenderState3D;
    updateScene(THREE, manager, state, rebuildInfrastructure);
    // Resume animation if idle — data changes need to be rendered
    const c = canvasRef.current;
    if (c && rAFRef.current === 0) {
      needsRenderRef.current = true;
      resumeAnimationRef.current?.();
    }
  }, []);

  // ── Mount: dynamic import + init ─────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let mounted = true;

    Promise.all([
      import('three'),
      // @ts-expect-error — OrbitControls has no type declarations in three@0.170+
      import('three/examples/jsm/controls/OrbitControls'),
    ]).then(([threeMod, orbitMod]) => {
      if (!mounted) return;

      const THREE = (threeMod as any).default || threeMod;
      // OrbitControls is a named export: `export { OrbitControls }` — no .default
      const OC = (orbitMod as any).OrbitControls;

      THREERef.current = THREE;

      const manager = new SceneManager();
      managerRef.current = manager;

      // Use container dimensions — canvas has 0x0 on first render because it was just conditionally shown.
      // ResizeObserver will keep size in sync after this initial set.
      const container = containerRef.current;
      const width = container ? container.clientWidth : canvas.getBoundingClientRect().width || 800;
      const height = container
        ? container.clientHeight
        : canvas.getBoundingClientRect().height || 600;
      manager.init(THREE, OC, canvas, width, height);

      // Initial scene build
      buildScene();

      // Idle-aware animation loop — stops rendering when camera settles
      let lastCamPos = { x: 0, y: 0, z: 0 };
      let idleFrames = 0;
      const IDLE_THRESHOLD = 5;

      function animate() {
        const controls = manager.getControls() as any;
        if (controls && controls.update) controls.update();

        const frameFn = manager.getFrameUpdate();
        if (frameFn) frameFn(THREE);

        // LerpEngine: advance animation and reposition computed result arrows in-place
        const engine = lerpEngineRef.current;
        if (engine && engine.hasTarget()) {
          const mode = engine.getMode();
          let needsFinalSync = false;

          if (mode === 'animating' || mode === 'animating_slide') {
            const stillAnimating = engine.tick();
            if (stillAnimating) {
              needsRenderRef.current = true;
            } else {
              needsFinalSync = true; // Animation just ended
            }
          } else if (mode === 'idle') {
            const stillFading = engine.tick();
            if (stillFading) needsRenderRef.current = true;
          } else if (mode === 'manual') {
            needsRenderRef.current = true;
          }

          // In-place update of positions for the current internal t
          if (mode !== 'idle' || needsFinalSync) {
            const snap = engine.compute3D();
            const meta = engine.getResultMeta3D();
            if (snap.resultCount === meta.length) {
              const lerpResults = meta.map((m, i) => ({
                id: m.id,
                label: m.label,
                color: m.color,
                operationType: m.operationType as any,
                vector: {
                  x: snap.computedResults[i * 3],
                  y: snap.computedResults[i * 3 + 1],
                  z: snap.computedResults[i * 3 + 2],
                },
              }));
              updateComputedResultPositions(THREE, manager, lerpResults);
            }
          }

          if (needsFinalSync) {
            // Animation finished — do a full data rebuild to sync final state
            buildScene(false);
          }
        }

        const renderer = manager.getRenderer();
        const camera = manager.getCamera();
        const scene = manager.getScene();
        if (renderer && camera && scene) {
          (renderer as any).render(scene, camera);
        }

        // Idle detection: stop the loop when camera stops moving
        const cam = manager.getCamera() as any;
        if (cam) {
          const pos = cam.position;
          const moved = pos.x !== lastCamPos.x || pos.y !== lastCamPos.y || pos.z !== lastCamPos.z;
          lastCamPos = { x: pos.x, y: pos.y, z: pos.z };
          idleFrames = moved ? 0 : idleFrames + 1;
        }

        const mode = lerpEngineRef.current?.getMode();
        const engineActive = mode === 'animating' || mode === 'animating_slide';
        if (idleFrames < IDLE_THRESHOLD || needsRenderRef.current || engineActive) {
          needsRenderRef.current = false;
          rAFRef.current = requestAnimationFrame(animate);
        } else {
          rAFRef.current = 0;
        }
      }
      animate();

      // Resume animation on any pointer interaction
      function resumeAnimation() {
        if (rAFRef.current === 0) {
          idleFrames = 0;
          rAFRef.current = requestAnimationFrame(animate);
        }
      }
      resumeAnimationRef.current = resumeAnimation;
      canvas.addEventListener('pointerdown', resumeAnimation);
      canvas.addEventListener('pointermove', resumeAnimation);
      canvas.addEventListener('wheel', resumeAnimation);
      resumeCleanupRef.current = () => {
        canvas.removeEventListener('pointerdown', resumeAnimation);
        canvas.removeEventListener('pointermove', resumeAnimation);
        canvas.removeEventListener('wheel', resumeAnimation);
      };

      // Rebuild requests now handled directly via buildScene() calls in effects
    });

    return () => {
      mounted = false;
      resumeCleanupRef.current?.();
      resumeCleanupRef.current = null;
      if (rAFRef.current) cancelAnimationFrame(rAFRef.current);
      managerRef.current?.dispose();
      managerRef.current = null;
    };
  }, [buildScene]);

  // ── Trigger rebuild on data changes (data-only, keep infrastructure) ──

  const prevComputedResultsRef = useRef<ComputedResult3D[]>([]);

  useEffect(() => {
    // Check if vectors actually changed (shallow comparison)
    const vectorsChanged =
      vectors.length !== prevVectorsRef.current.length ||
      vectors.some((v, i) => v !== prevVectorsRef.current[i]);

    // Check if matrices actually changed
    const matricesChanged =
      matrices.length !== prevMatricesRef.current.length ||
      matrices.some((m, i) => m !== prevMatricesRef.current[i]);

    // Check if computed results changed
    const computedResultsChanged =
      computedResults.length !== prevComputedResultsRef.current.length ||
      computedResults.some((r, i) => r !== prevComputedResultsRef.current[i]);

    if (
      vectorsChanged ||
      matricesChanged ||
      computedResultsChanged ||
      activeMatrixId !== activeMatrixIdRef.current
    ) {
      // Update previous refs
      prevVectorsRef.current = vectors;
      prevMatricesRef.current = matrices;
      prevComputedResultsRef.current = computedResults;
      // Data-only rebuild — keeps grids, axes, floor alive
      buildScene(false);
    }
  }, [vectors, matrices, computedResults, activeMatrixId, buildScene]);

  // ── Trigger full rebuild on theme changes (infrastructure + data) ──

  useEffect(() => {
    buildScene(true);
  }, [canvasTheme, buildScene]);

  // ── Trigger full rebuild on visualizer toggle changes ──

  useEffect(() => {
    buildScene(true);
  }, [visualizerStates, visualizerArgs, buildScene]);

  // ── ResizeObserver ────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const observer = new ResizeObserver((entries) => {
      // Debounce resize events to prevent excessive updates
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
      resizeTimeoutRef.current = setTimeout(() => {
        for (const entry of entries) {
          managerRef.current?.setSize(entry.contentRect.width, entry.contentRect.height);
        }
      }, 100); // 100ms debounce
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
    };
  }, []);

  // ── Raycasting for hover & drag detection ────────────────────────────

  const onDragVectorRef = useRef(onDragVector);
  useEffect(() => {
    onDragVectorRef.current = onDragVector;
  }, [onDragVector]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const _c: HTMLCanvasElement = canvas; // narrow for closure scope
    let draggingId: string | null = null;
    let dragPlane: any = null; // THREE.Plane

    function getIntersects(e: PointerEvent, raycaster: any) {
      const THREE = THREERef.current;
      const manager = managerRef.current;
      if (!THREE || !manager) return null;

      const rect = _c.getBoundingClientRect();
      const mouse = new (THREE as any).Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const camera = manager.getCamera() as any;
      const scene = manager.getScene() as any;
      if (!camera || !scene) return null;

      raycaster.setFromCamera(mouse, camera);

      const arrowObjects: any[] = [];
      scene.traverse((obj: any) => {
        if (obj.type === 'ArrowHelper' || obj.isLine || obj.isMesh) {
          arrowObjects.push(obj);
        }
      });

      return raycaster.intersectObjects(arrowObjects, false);
    }

    function onPointerDown(e: PointerEvent) {
      const THREE = THREERef.current;
      if (!THREE) return;

      const raycaster = new (THREE as any).Raycaster();
      const intersects = getIntersects(e, raycaster);
      if (!intersects) return;

      let hitVectorId: string | null = null;
      const hitPoint = new (THREE as any).Vector3();

      if (intersects.length > 0 && intersects[0].distance < 1) {
        let obj: any = intersects[0].object;
        while (obj) {
          if (obj.userData?.vectorId) {
            hitVectorId = obj.userData.vectorId;
            hitPoint.copy(intersects[0].point);
            break;
          }
          obj = obj.parent;
        }
      }

      if (hitVectorId) {
        draggingId = hitVectorId;
        const manager = managerRef.current;
        if (manager) {
          const camera = manager.getCamera() as any;
          const controls = manager.getControls() as any;
          if (controls) controls.enabled = false;

          const normal = camera.getWorldDirection(new (THREE as any).Vector3()).negate();
          dragPlane = new (THREE as any).Plane().setFromNormalAndCoplanarPoint(normal, hitPoint);
        }
        _c.setPointerCapture(e.pointerId);
      }
    }

    function onPointerMove(e: PointerEvent) {
      const THREE = THREERef.current;
      if (!THREE) return;

      const raycaster = new (THREE as any).Raycaster();

      if (draggingId && dragPlane) {
        const manager = managerRef.current;
        if (!manager) return;
        const rect = _c.getBoundingClientRect();
        const mouse = new (THREE as any).Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(mouse, manager.getCamera() as any);

        const point = raycaster.ray.intersectPlane(dragPlane, new (THREE as any).Vector3());
        if (point && onDragVectorRef.current) {
          onDragVectorRef.current(draggingId, point.x, point.y, point.z);
        }
        return; // skip hover while dragging
      }

      const intersects = getIntersects(e, raycaster);
      if (!intersects) return;

      let hitVectorId: string | null = null;
      if (intersects.length > 0 && intersects[0].distance < 1) {
        let obj: any = intersects[0].object;
        while (obj) {
          if (obj.userData?.vectorId) {
            hitVectorId = obj.userData.vectorId;
            break;
          }
          obj = obj.parent;
        }
      }

      if (hitVectorId !== hoveredVectorIdRef.current) {
        hoveredVectorIdRef.current = hitVectorId;
        onHoverChange(hitVectorId);
      }

      _c.style.cursor = hitVectorId ? 'pointer' : 'grab';
    }

    function onPointerUp(e: PointerEvent) {
      if (draggingId) {
        draggingId = null;
        dragPlane = null;
        const manager = managerRef.current;
        if (manager) {
          const controls = manager.getControls() as any;
          if (controls) controls.enabled = true;
        }
        _c.releasePointerCapture(e.pointerId);
      }
    }

    _c.addEventListener('pointerdown', onPointerDown);
    _c.addEventListener('pointermove', onPointerMove);
    _c.addEventListener('pointerup', onPointerUp);
    _c.addEventListener('pointercancel', onPointerUp);

    return () => {
      _c.removeEventListener('pointerdown', onPointerDown);
      _c.removeEventListener('pointermove', onPointerMove);
      _c.removeEventListener('pointerup', onPointerUp);
      _c.removeEventListener('pointercancel', onPointerUp);
    };
  }, [onHoverChange]);

  // Least Squares calculation
  const showLeastSquares = !!(visualizerStates?.leastSquares && vectors.length >= 2);
  let leastSquaresFit: { slope: number; intercept: number; r2: number } | null = null;
  if (showLeastSquares) {
    const args = visualizerArgs?.['leastSquares'];
    const dataVectors =
      args && args.length > 0 ? vectors.filter((v) => args.includes(v.id)) : vectors;

    if (dataVectors.length >= 2) {
      try {
        const points = dataVectors.map((v) => [v.x, v.y] as [number, number]);
        const fit = fitLine(points);
        leastSquaresFit = {
          slope: fit.slope,
          intercept: fit.intercept,
          r2: fit.r2,
        };
      } catch (err) {
        console.error('Least squares fit error in React:', err);
      }
    }
  }

  let equationText = '';
  let r2Text = '';
  if (leastSquaresFit) {
    const { slope, intercept, r2 } = leastSquaresFit;
    const sign = intercept >= 0 ? '+' : '-';
    equationText = `y = ${slope.toFixed(3)}x ${sign} ${Math.abs(intercept).toFixed(3)}`;
    r2Text = `R² = ${r2.toFixed(4)}`;
  }

  // ── Render ─────────────────────────────────────────────────────

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}
    >
      <canvas ref={canvasRef} style={{ display: 'block', cursor: 'grab' }} />
      {leastSquaresFit && (
        <div
          className="absolute bottom-4 left-4 z-10 p-3 rounded-lg border backdrop-blur-md transition-all duration-300"
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            zIndex: 10,
            padding: '12px',
            borderRadius: '8px',
            borderWidth: '1px',
            borderStyle: 'solid',
            backdropFilter: 'blur(8px)',
            backgroundColor: canvasTheme?.tooltipBg
              ? `${canvasTheme.tooltipBg}dd`
              : 'rgba(26, 26, 46, 0.85)',
            borderColor: canvasTheme?.axisColor
              ? `${canvasTheme.axisColor}33`
              : 'rgba(255, 255, 255, 0.1)',
            color: canvasTheme?.tooltipText ?? '#eee',
            fontFamily: 'monospace',
            fontSize: '12px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          }}
        >
          <div style={{ color: '#3498db', fontWeight: 'bold', marginBottom: '4px' }}>
            Least Squares Fit
          </div>
          <div style={{ color: canvasTheme?.tickLabelColor ?? '#aaa' }}>{equationText}</div>
          <div style={{ color: canvasTheme?.tickLabelColor ?? '#aaa', marginTop: '2px' }}>
            {r2Text}
          </div>
        </div>
      )}
    </div>
  );
});
