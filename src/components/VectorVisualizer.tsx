'use client';

import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Menu } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTheme } from '../lib/ThemeContext';
import type { CanvasTheme } from '../lib/renderer/types';
import { eigenDecomposition } from '../lib/math/matrix2x2';
import { orthonormalize } from '../lib/math/gram-schmidt';
import { svd2x2 } from '../lib/math/svd';
import type { ThreeRendererHandle } from './ThreeRenderer';
import { Sidebar } from './Sidebar/Sidebar';
import { ComplexMappingType } from './Sidebar/ComplexConformalPresets';
import { ExportBar } from './ExportBar';
import { TopBar } from './TopBar/TopBar';
import type {
  Vector2D,
  Matrix2x2,
  Viewport,
  ComputedResult,
  NumericResult,
  RenderMode,
  Vector3D,
  Matrix3x3,
  ComputedResult3D,
  VectorLockProperty,
  VectorLocks,
  OperationType,
  OperationType3D,
  AnimationType,
} from '../types/index';
import {
  VECTOR_COLORS,
  MATRIX_COLORS,
  nextVectorName,
  nextMatrixName,
  MAX_VECTORS,
  MAX_MATRICES,
  MAX_RESULTS,
} from '../types/index';
import {
  add as vec2dAdd,
  sub as vec2dSub,
  scalarMul as vec2dScalarMul,
  dot as vec2dDot,
  cross as vec2dCross,
  magnitude as vec2dMagnitude,
  angleDeg as vec2dAngleDeg,
} from '../lib/math/vector2d';
import { transformPoint as transformPoint2D } from '../lib/math/matrix2x2';
import {
  add as vec3dAdd,
  sub as vec3dSub,
  scalarMul as vec3dScalarMul,
  dot as vec3dDot,
  cross as vec3dCross,
  magnitude as vec3dMagnitude,
} from '../lib/math/vector3d';
import { transformPoint as transformPoint3D } from '../lib/math/matrix3x3';
import { zoomToward } from '../lib/math/viewport';
import { LerpEngine, type LerpMode } from '../lib/engine/LerpEngine';

// Dynamically import renderers to avoid SSR issues
const CanvasRenderer = dynamic(() => import('./CanvasRenderer'), { ssr: false });
const ThreeRenderer = dynamic(() => import('./ThreeRenderer'), { ssr: false });
const PlaybackBar = dynamic(() => import('./PlaybackBar'), { ssr: false });

// ── Projection helpers ────────────────────────────────────────

function project2Dto3D(vectors: Vector2D[]): Vector3D[] {
  return vectors.map((v) => ({ ...v, z: 0 }));
}

function projectMatrix2Dto3D(matrices: Matrix2x2[]): Matrix3x3[] {
  return matrices.map((m) => ({
    id: m.id,
    name: m.name,
    m00: m.a,
    m01: m.b,
    m02: 0,
    m10: m.c,
    m11: m.d,
    m12: 0,
    m20: 0,
    m21: 0,
    m22: 1,
    color: m.color,
  }));
}

function project3Dto2D(vectors3D: Vector3D[]): Vector2D[] {
  return vectors3D.map((v) => ({
    id: v.id,
    name: v.name,
    x: v.x,
    y: v.y,
    color: v.color,
    visible: v.visible,
  }));
}

function projectMatrix3Dto2D(matrices3D: Matrix3x3[]): Matrix2x2[] {
  return matrices3D.map((m) => ({
    id: m.id,
    name: m.name,
    a: m.m00,
    b: m.m01,
    c: m.m10,
    d: m.m11,
    color: m.color,
  }));
}

const getRandomColor = () => {
  const safeColors = [
    '#ef4444',
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#a855f7',
    '#ec4899',
    '#14b8a6',
    '#f97316',
  ];
  return safeColors[Math.floor(Math.random() * safeColors.length)];
};

// ── Component ─────────────────────────────────────────────────

export default function VectorVisualizer() {
  // ── Mode state ─────────────────────────────────────────────
  const [renderMode, setRenderMode] = useState<RenderMode>('2d');

  // Default matrix ID for initial load
  const DEFAULT_MATRIX_ID = 'default-matrix-a';

  // ── 2D State ───────────────────────────────────────────────
  const [vectors, setVectors] = useState<Vector2D[]>([
    { id: '1', name: nextVectorName(0), x: 2, y: 1, color: '#FF6B6B' },
    { id: '2', name: nextVectorName(1), x: -1, y: 2, color: '#4ECDC4' },
  ]);
  const [matrices, setMatrices] = useState<Matrix2x2[]>([
    {
      id: DEFAULT_MATRIX_ID,
      name: nextMatrixName(0),
      a: 1,
      b: 0,
      c: 0,
      d: 1,
      color: MATRIX_COLORS[0],
    },
  ]);
  const [activeMatrixId, setActiveMatrixId] = useState<string | null>(DEFAULT_MATRIX_ID);
  const [viewport, setViewport] = useState<Viewport>({ originX: 0, originY: 0, scale: 60 });
  const [hoveredVectorId, setHoveredVectorId] = useState<string | null>(null);
  const [computedResults, setComputedResults] = useState<ComputedResult[]>([]);
  const [numericResults, setNumericResults] = useState<NumericResult[]>([]);

  // ── Lock state (per-vector, per-property) ──────────────────
  const [vectorLocks, setVectorLocks] = useState<VectorLocks>({});

  // ── 3D State ───────────────────────────────────────────────
  const [vectors3D, setVectors3D] = useState<Vector3D[]>([
    { id: '1', name: nextVectorName(0), x: 2, y: 1, z: 0, color: '#FF6B6B' },
    { id: '2', name: nextVectorName(1), x: -1, y: 2, z: 0, color: '#4ECDC4' },
  ]);
  const [matrices3D, setMatrices3D] = useState<Matrix3x3[]>([
    {
      id: DEFAULT_MATRIX_ID,
      name: nextMatrixName(0),
      m00: 1,
      m01: 0,
      m02: 0,
      m10: 0,
      m11: 1,
      m12: 0,
      m20: 0,
      m21: 0,
      m22: 1,
      color: MATRIX_COLORS[0],
    },
  ]);
  const [activeMatrixId3D, setActiveMatrixId3D] = useState<string | null>(DEFAULT_MATRIX_ID);
  const [hoveredVectorId3D, setHoveredVectorId3D] = useState<string | null>(null);
  const [computedResults3D, setComputedResults3D] = useState<ComputedResult3D[]>([]);
  const [numericResults3D, setNumericResults3D] = useState<NumericResult[]>([]);

  // Ref for canvas dimensions (used by zoom in/out)
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // ── LerpEngine (ref-based, not state — avoids re-render cascades at 60fps) ──
  // Created once, so it can be read during render without touching a ref.
  const [lerpEngine] = useState(() => new LerpEngine());
  const lerpEngineRef = useRef(lerpEngine);
  const [lerpT, setLerpT] = useState(1); // for PlaybackBar display (throttled)
  const [lerpMode, setLerpMode] = useState<LerpMode>('idle');
  const lerpTDisplayRef = useRef(1); // last t value pushed to DOM
  const lerpModeRef = useRef<LerpMode>('idle');

  // ── Animation type state ────────────────────────────────────
  const [animationType, setAnimationType] = useState<AnimationType>('origin_to_result');
  const [animationsEnabled, setAnimationsEnabled] = useState(true);

  const handleAnimationTypeChange = useCallback((type: AnimationType) => {
    setAnimationType(type);
    const engine = lerpEngineRef.current;
    engine.setAnimationType(type);
    // Reset engine when switching away from matrix_transform to avoid stale state
    if (type !== 'matrix_transform') {
      engine.flush();
      engine.setT(1);
      setLerpT(1);
      setLerpMode('idle');
    }
  }, []);

  const handleToggleAnimations = useCallback(() => {
    setAnimationsEnabled((prev) => {
      const next = !prev;
      if (!next) {
        // Turning off: cancel any running animation and jump to t=1
        const engine = lerpEngineRef.current;
        if (engine.getMode() !== 'idle') {
          engine.pauseAnimation();
          engine.setT(1);
          setLerpT(1);
          setLerpMode('idle');
        }
      }
      return next;
    });
  }, []);

  // Keep lerpModeRef in sync with lerpMode state (for rAF closure reads)
  useEffect(() => {
    lerpModeRef.current = lerpMode;
  }, [lerpMode]);

  // Mobile sidebar drawer state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Visibility toggles
  const [visualizerStates, setVisualizerStates] = useState<Record<string, boolean>>({
    transformedGrid: true,
    eigenvectors: false,
    basisVectors: true,
    determinant: false,
    svd: false,
    gramSchmidt: false,
    kernelImage: false,
    leastSquares: false,
    spanShading: false,
    projectionSnapper: false,
  });

  const toggleVisualizer = useCallback((id: string) => {
    setVisualizerStates((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const [visualizerArgs, setVisualizerArgs] = useState<Record<string, string[]>>({});

  const [complexMapping, setComplexMapping] = useState<ComplexMappingType>('none');

  // Theme
  const { theme } = useTheme();

  // Memoize canvas theme to avoid unnecessary re-renders
  const canvasTheme = useMemo<CanvasTheme>(
    () => ({
      canvasBg: theme.canvasBg,
      gridMinor: theme.gridMinor,
      gridMajor: theme.gridMajor,
      axisColor: theme.axisColor,
      tickLabelColor: theme.tickLabelColor,
      tooltipBg: theme.tooltipBg,
      tooltipText: theme.tooltipText,
    }),
    [theme]
  );

  // Memoized mathematical computations - computed once per dependency change, not per frame
  const activeMatrix = useMemo(() => {
    if (!activeMatrixId) return null;
    return matrices.find((m) => m.id === activeMatrixId) ?? null;
  }, [matrices, activeMatrixId]);
  const eigenResult = useMemo(() => {
    if (!activeMatrix) return null;
    return eigenDecomposition(activeMatrix);
  }, [activeMatrix]);
  const gramSchmidtBasis = useMemo(() => {
    const selectedIds = visualizerArgs['gramSchmidt'];
    let basisVectors = vectors;

    if (selectedIds && selectedIds.length > 0) {
      basisVectors = selectedIds
        .map((id) => vectors.find((v) => v.id === id))
        .filter((v): v is Vector2D => v !== undefined);
    } else if (vectors.length >= 2) {
      basisVectors = [vectors[0], vectors[1]];
    }

    if (basisVectors.length < 1) return [];
    return orthonormalize(basisVectors.map((v) => ({ x: v.x, y: v.y })));
  }, [vectors, visualizerArgs]);
  const svdResult = useMemo(() => {
    if (!activeMatrix) return null;
    return svd2x2(activeMatrix);
  }, [activeMatrix]);

  // Ref to ThreeRenderer for 3D camera zoom controls
  const threeRendererRef = useRef<ThreeRendererHandle | null>(null);

  // ── Mode toggle with data projection ───────────────────────

  const toggleRenderMode = useCallback(() => {
    setRenderMode((prev) => {
      if (prev === '2d') {
        // Project current 2D state → 3D on first switch
        setVectors3D(project2Dto3D(vectors));
        setMatrices3D(projectMatrix2Dto3D(matrices));
        setActiveMatrixId3D(activeMatrixId);
      } else {
        // Project current 3D state → 2D on switch back
        setVectors(project3Dto2D(vectors3D));
        setMatrices(projectMatrix3Dto2D(matrices3D));
        setActiveMatrixId(activeMatrixId3D);
      }
      return prev === '2d' ? '3d' : '2d';
    });
  }, [vectors, matrices, activeMatrixId, vectors3D, matrices3D, activeMatrixId3D]);

  // ── 2D Vector CRUD ────────────────────────────────────────

  const addVector = useCallback(() => {
    if (vectors.length >= MAX_VECTORS) {
      console.warn('Maximum vector limit reached (20)');
      return;
    }
    const idx = vectors.length;
    setVectors((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: nextVectorName(idx),
        x: 0,
        y: 0,
        color: VECTOR_COLORS[idx % VECTOR_COLORS.length],
      },
    ]);
  }, [vectors.length]);

  const addVectorWithCoords = useCallback(
    (x: number, y: number) => {
      if (vectors.length >= MAX_VECTORS) {
        console.warn('Maximum vector limit reached (20)');
        return;
      }
      setVectors((prev) => {
        const idx = prev.length;
        return [
          ...prev,
          {
            id: crypto.randomUUID(),
            name: nextVectorName(idx),
            x,
            y,
            color: VECTOR_COLORS[idx % VECTOR_COLORS.length],
          },
        ];
      });
    },
    [vectors.length]
  );

  const deleteVector = useCallback((id: string) => {
    setVectors((prev) => prev.filter((v) => v.id !== id));
    setComputedResults((prev) => prev.filter((r) => !r.label.includes(id)));
    lerpEngineRef.current.flush();
  }, []);

  const updateVector = useCallback((id: string, x: number, y: number) => {
    setVectors((prev) => prev.map((v) => (v.id === id ? { ...v, x, y } : v)));
    lerpEngineRef.current.flush();
  }, []);

  const updateVectorColor = useCallback((id: string, color: string) => {
    setVectors((prev) => prev.map((v) => (v.id === id ? { ...v, color } : v)));
  }, []);

  const toggleVectorVisibility = useCallback((id: string) => {
    setVectors((prev) =>
      prev.map((v) => (v.id === id ? { ...v, visible: v.visible === false ? true : false } : v))
    );
  }, []);

  const toggleVectorLock = useCallback((vectorId: string, prop: VectorLockProperty) => {
    setVectorLocks((prev) => {
      const locks = new Set(prev[vectorId] ?? []);
      if (locks.has(prop)) {
        locks.delete(prop);
      } else {
        locks.add(prop);
      }
      return { ...prev, [vectorId]: locks };
    });
  }, []);

  // ── 2D Matrix CRUD ────────────────────────────────────────

  const addMatrix = useCallback(() => {
    const idx = matrices.length;
    setMatrices((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: nextMatrixName(idx),
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        color: MATRIX_COLORS[idx % MATRIX_COLORS.length],
      },
    ]);
  }, [matrices.length]);

  const deleteMatrix = useCallback((id: string) => {
    setMatrices((prev) => prev.filter((m) => m.id !== id));
    setActiveMatrixId((prevId) => {
      if (prevId === id) {
        setComputedResults([]);
        return null;
      }
      return prevId;
    });
    lerpEngineRef.current.flush();
  }, []);

  const updateMatrix = useCallback(
    (id: string, a: number, b: number, c: number, d: number) => {
      // When matrix_transform mode is active, animate the matrix change
      const engine = lerpEngineRef.current;
      const currentAnimType = engine.getAnimationType();

      if (animationsEnabled && currentAnimType === 'matrix_transform') {
        setMatrices((prev) => {
          const prevMatrix = prev.find((m) => m.id === id);
          if (!prevMatrix) return prev;
          // Don't animate if values haven't actually changed
          if (prevMatrix.a === a && prevMatrix.b === b && prevMatrix.c === c && prevMatrix.d === d)
            return prev;

          const next = prev.map((m) => (m.id === id ? { ...m, a, b, c, d } : m));
          const activeIdx = prev.findIndex((m) => m.id === activeMatrixId);

          engine.setupMatrixChangeAnimation(
            vectors,
            prev,
            next,
            computedResults,
            activeIdx >= 0 ? activeIdx : 0
          );
          engine.startAnimation();
          setLerpMode('animating');

          return next;
        });
      } else {
        setMatrices((prev) => prev.map((m) => (m.id === id ? { ...m, a, b, c, d } : m)));
        engine.flush();
      }
    },
    [animationsEnabled, activeMatrixId, vectors, computedResults]
  );

  const toggleMatrixActive = useCallback((id: string) => {
    setActiveMatrixId((prev) => (prev === id ? null : id));
  }, []);

  // ── 3D Vector CRUD ────────────────────────────────────────

  const addVector3D = useCallback(() => {
    const idx = vectors3D.length;
    setVectors3D((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: nextVectorName(idx),
        x: 0,
        y: 0,
        z: 0,
        color: VECTOR_COLORS[idx % VECTOR_COLORS.length],
      },
    ]);
  }, [vectors3D.length]);

  const addVectorWithCoords3D = useCallback(
    (x: number, y: number, z: number) => {
      setVectors3D((prev) => {
        const idx = prev.length;
        return [
          ...prev,
          {
            id: crypto.randomUUID(),
            name: nextVectorName(idx),
            x,
            y,
            z,
            color: VECTOR_COLORS[idx % VECTOR_COLORS.length],
          },
        ];
      });
    },
    [vectors3D.length]
  );

  const deleteVector3D = useCallback((id: string) => {
    setVectors3D((prev) => prev.filter((v) => v.id !== id));
    setComputedResults3D((prev) => prev.filter((r) => !r.label.includes(id)));
    lerpEngineRef.current.flush();
  }, []);

  const updateVector3D = useCallback((id: string, x: number, y: number, z: number) => {
    setVectors3D((prev) => prev.map((v) => (v.id === id ? { ...v, x, y, z } : v)));
    lerpEngineRef.current.flush();
  }, []);

  const updateVectorColor3D = useCallback((id: string, color: string) => {
    setVectors3D((prev) => prev.map((v) => (v.id === id ? { ...v, color } : v)));
  }, []);

  const toggleVectorVisibility3D = useCallback((id: string) => {
    setVectors3D((prev) =>
      prev.map((v) => (v.id === id ? { ...v, visible: v.visible === false ? true : false } : v))
    );
  }, []);

  // ── 3D Matrix CRUD ────────────────────────────────────────

  const addMatrix3D = useCallback(() => {
    const idx = matrices3D.length;
    setMatrices3D((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: nextMatrixName(idx),
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
        color: MATRIX_COLORS[idx % MATRIX_COLORS.length],
      },
    ]);
  }, [matrices3D.length]);

  const deleteMatrix3D = useCallback((id: string) => {
    setMatrices3D((prev) => prev.filter((m) => m.id !== id));
    setActiveMatrixId3D((prevId) => {
      if (prevId === id) {
        setComputedResults3D([]);
        return null;
      }
      return prevId;
    });
    lerpEngineRef.current.flush();
  }, []);

  const updateMatrix3D = useCallback(
    (
      id: string,
      m00: number,
      m01: number,
      m02: number,
      m10: number,
      m11: number,
      m12: number,
      m20: number,
      m21: number,
      m22: number
    ) => {
      setMatrices3D((prev) =>
        prev.map((m) => (m.id === id ? { ...m, m00, m01, m02, m10, m11, m12, m20, m21, m22 } : m))
      );
      lerpEngineRef.current.flush();
    },
    []
  );

  const toggleMatrixActive3D = useCallback((id: string) => {
    setActiveMatrixId3D((prev) => (prev === id ? null : id));
  }, []);

  // ── Pointer interaction (2D only — 3D handles drag internally) ──

  /**
   * Apply lock constraints to a proposed (newX, newY) update.
   * Handles all lock combinations properly — constraints that would conflict
   * (e.g. norm+x) are solved algebraically rather than sequentially.
   */
  const applyLockConstraints = useCallback(
    (vec: Vector2D, newX: number, newY: number): { x: number; y: number } => {
      const locks = vectorLocks[vec.id];
      if (!locks || locks.size === 0) return { x: newX, y: newY };

      const hasX = locks.has('x');
      const hasY = locks.has('y');
      const hasNorm = locks.has('norm');
      const hasAngle = locks.has('angle');

      const oldMag = vec2dMagnitude(vec);
      const oldAngleRad = Math.atan2(vec.y, vec.x);

      // ─── Fully constrained combinations → freeze vector ───────
      // x+y, norm+angle, x+angle, y+angle (with norm), etc.
      if (
        (hasX && hasY) ||
        (hasNorm && hasAngle) ||
        (hasX && hasY && hasNorm) ||
        (hasX && hasY && hasAngle)
      ) {
        return { x: vec.x, y: vec.y };
      }

      // ─── norm + x: solve y from magnitude constraint ──────────
      // |v| = sqrt(x² + y²) = oldMag, x = vec.x → y = ±sqrt(oldMag² - x²)
      if (hasNorm && hasX) {
        const xFixed = vec.x;
        const ySq = oldMag * oldMag - xFixed * xFixed;
        if (ySq < 0) return { x: vec.x, y: vec.y }; // impossible — freeze
        const yAbs = Math.sqrt(ySq);
        // Pick sign from the proposed drag direction
        const ySign = newY >= 0 ? 1 : -1;
        return { x: xFixed, y: ySign * yAbs };
      }

      // ─── norm + y: solve x from magnitude constraint ──────────
      if (hasNorm && hasY) {
        const yFixed = vec.y;
        const xSq = oldMag * oldMag - yFixed * yFixed;
        if (xSq < 0) return { x: vec.x, y: vec.y };
        const xAbs = Math.sqrt(xSq);
        const xSign = newX >= 0 ? 1 : -1;
        return { x: xSign * xAbs, y: yFixed };
      }

      // ─── angle + x: x is fixed, y is determined by angle ─────
      if (hasAngle && hasX) {
        const cosA = Math.cos(oldAngleRad);
        // If angle points vertically (cos≈0), x-lock overrides
        if (Math.abs(cosA) < 1e-10) return { x: vec.x, y: vec.y };
        const yFromAngle = vec.x * Math.tan(oldAngleRad);
        return { x: vec.x, y: yFromAngle };
      }

      // ─── angle + y: y is fixed, x is determined by angle ─────
      if (hasAngle && hasY) {
        const sinA = Math.sin(oldAngleRad);
        if (Math.abs(sinA) < 1e-10) return { x: vec.x, y: vec.y };
        const xFromAngle = vec.y / Math.tan(oldAngleRad);
        return { x: xFromAngle, y: vec.y };
      }

      // ─── Single locks ────────────────────────────────────────

      // Lock X only: keep x, allow y to change freely
      if (hasX) {
        return { x: vec.x, y: newY };
      }

      // Lock Y only: keep y, allow x to change freely
      if (hasY) {
        return { x: newX, y: vec.y };
      }

      // Lock Norm only: scale proposed (x,y) to match old magnitude
      if (hasNorm) {
        const newMag = Math.sqrt(newX * newX + newY * newY);
        if (newMag > 1e-10 && oldMag > 1e-10) {
          const scale = oldMag / newMag;
          return { x: newX * scale, y: newY * scale };
        }
        return { x: vec.x, y: vec.y };
      }

      // Lock Angle only: project onto old direction, allow magnitude to change
      if (hasAngle) {
        const proposedMag = Math.sqrt(newX * newX + newY * newY);
        return {
          x: proposedMag * Math.cos(oldAngleRad),
          y: proposedMag * Math.sin(oldAngleRad),
        };
      }

      return { x: newX, y: newY };
    },
    [vectorLocks]
  );

  const onPointerInteraction = useCallback(
    (type: 'drag' | 'pan', data: any) => {
      if (type === 'drag') {
        const { vectorId, x, y } = data;
        if (vectorId !== undefined && x !== undefined && y !== undefined) {
          setVectors((prev) => {
            const hasChanged = prev.some((v) => v.id === vectorId && (v.x !== x || v.y !== y));
            if (!hasChanged) return prev;
            return prev.map((v) => {
              if (v.id !== vectorId) return v;
              const constrained = applyLockConstraints(v, x, y);
              return { ...v, x: constrained.x, y: constrained.y };
            });
          });
          lerpEngineRef.current.flush();
        }
      } else if (type === 'pan') {
        const vp = data.viewport;
        if (vp) setViewport(vp);
      }
    },
    [applyLockConstraints]
  );

  // ── Zoom / Viewport (2D) + 3D camera zoom ─────────────────────

  const zoomIn = useCallback(() => {
    if (renderMode === '3d') {
      threeRendererRef.current?.zoomIn();
    } else {
      setViewport((prev) => zoomToward(prev, 1.3, prev.originX, prev.originY));
    }
  }, [renderMode]);

  const zoomOut = useCallback(() => {
    if (renderMode === '3d') {
      threeRendererRef.current?.zoomOut();
    } else {
      setViewport((prev) => zoomToward(prev, 1 / 1.3, prev.originX, prev.originY));
    }
  }, [renderMode]);

  const resetViewport = useCallback(() => {
    if (renderMode === '3d') {
      threeRendererRef.current?.resetCamera();
    } else if (canvasContainerRef.current) {
      const rect = canvasContainerRef.current.getBoundingClientRect();
      setViewport({ originX: rect.width / 2, originY: rect.height / 2, scale: 60 });
    } else {
      setViewport({ originX: 300, originY: 300, scale: 60 });
    }
  }, [renderMode]);

  // ── Auto-center viewport on initial load ─────────────────────
  useEffect(() => {
    let timer: number;
    const initViewport = () => {
      if (canvasContainerRef.current) {
        const rect = canvasContainerRef.current.getBoundingClientRect();
        // Wait until the container has actual dimensions from the CSS layout
        if (rect.width > 0 && rect.height > 0) {
          setViewport((prev) => ({ ...prev, originX: rect.width / 2, originY: rect.height / 2 }));
        } else {
          timer = window.setTimeout(initViewport, 50);
        }
      } else {
        timer = window.setTimeout(initViewport, 50);
      }
    };
    initViewport();
    return () => clearTimeout(timer);
  }, []);

  // ── Hover change ───────────────────────────────────────────

  const onHoverChange = useCallback((vectorId: string | null) => {
    setHoveredVectorId(vectorId);
  }, []);

  const onHoverChange3D = useCallback((vectorId: string | null) => {
    setHoveredVectorId3D(vectorId);
  }, []);

  // ── LerpEngine: sync 2D/3D mode and throttle t/mode display ──
  useEffect(() => {
    lerpEngineRef.current.set3D(renderMode === '3d');
  }, [renderMode]);

  useEffect(() => {
    let rafId: number;
    const THROTTLE_MS = 42; // ~24fps for DOM updates
    let lastUpdate = 0;

    function syncDisplay() {
      const engine = lerpEngineRef.current;
      const now = performance.now();
      if (now - lastUpdate >= THROTTLE_MS) {
        const t = engine.getT();
        const mode = engine.getMode();
        if (t !== lerpTDisplayRef.current || mode !== lerpModeRef.current) {
          lerpTDisplayRef.current = t;
          setLerpT(t);
          setLerpMode(mode);
        }
        lastUpdate = now;
      }
      rafId = requestAnimationFrame(syncDisplay);
    }
    syncDisplay();
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── PlaybackBar callbacks ──────────────────────────────────
  const handleLerpTChange = useCallback((t: number) => {
    const engine = lerpEngineRef.current;
    // When scrubbing in tip-to-tail mode, park the slide at 1
    // so Vector B stays at A's tip while t controls the resultant
    if (engine.getAnimationType() === 'tip_to_tail' && engine.getSlideProgress() < 1) {
      engine.completeSlide();
    }
    engine.setT(t);
    setLerpT(t);
    setLerpMode(engine.getMode());
  }, []);

  const handleLerpPlay = useCallback(() => {
    const engine = lerpEngineRef.current;
    const mode = engine.getMode();
    if (
      mode === 'manual' &&
      engine.getAnimationType() === 'tip_to_tail' &&
      engine.getSlideProgress() < 1
    ) {
      // Resume from paused slide — restart slide from current progress
      engine.startTipToTailAnimation();
      setLerpMode('animating_slide');
    } else if (engine.getAnimationType() === 'matrix_transform' && !engine.hasTarget()) {
      // No existing animation setup: animate from identity → current matrix
      const activeIdx = matrices.findIndex((m) => m.id === activeMatrixId);
      const idx = activeIdx >= 0 ? activeIdx : 0;
      engine.flush();

      // Set up identity → current matrix animation
      const identityMatrices = matrices.map((m, i) => ({
        ...m,
        a: i === idx ? 1 : m.a,
        b: i === idx ? 0 : m.b,
        c: i === idx ? 0 : m.c,
        d: i === idx ? 1 : m.d,
      }));
      engine.setupMatrixChangeAnimation(vectors, identityMatrices, matrices, computedResults, idx);
      engine.startAnimation();
      setLerpMode('animating');
    } else {
      engine.startAnimation();
      setLerpMode('animating');
    }
  }, [matrices, activeMatrixId, vectors, computedResults]);

  const handleLerpPause = useCallback(() => {
    lerpEngineRef.current.pauseAnimation();
    setLerpMode(lerpEngineRef.current.getMode());
  }, []);

  const handleLerpRewind = useCallback(() => {
    lerpEngineRef.current.rewindAnimation();
    setLerpMode('animating');
  }, []);

  // ── 2D Operation handlers ──────────────────────────────────

  /** Helper: add a computed result vector and trigger animation based on selected type. */
  const addResultWithLerp2D = useCallback(
    (
      label: string,
      resultVec: { x: number; y: number },
      color: string,
      operationType: OperationType,
      operandA?: Vector2D,
      operandB?: Vector2D
    ) => {
      const engine = lerpEngineRef.current;

      const newId = crypto.randomUUID();
      const newResult: ComputedResult = {
        id: newId,
        label,
        vector: resultVec,
        color,
        operationType,
      };

      // Clear residual state from previous animation
      engine.flush();

      // Snapshot source state (current vectors/matrices/results)
      engine.setSource2D(vectors, matrices, computedResults);

      // Add the result to React state
      setComputedResults((prev) => [...prev, newResult]);

      // Set target state (with the new result included) — the new result animates from origin
      const newResults = [...computedResults, newResult];
      engine.setResultMeta2D(newResults);
      engine.setTarget2D(vectors, matrices, newResults, newResults.length - 1);

      // Animations disabled: jump straight to t=1
      if (!animationsEnabled) {
        engine.setT(1);
        setLerpT(1);
        setLerpMode('idle');
        return;
      }

      // Choose animation based on type
      const currentAnimType = engine.getAnimationType();

      if (
        currentAnimType === 'tip_to_tail' &&
        (operationType === 'add' || operationType === 'sub') &&
        operandA &&
        operandB
      ) {
        // Tip-to-tail: set operands and start two-phase animation
        // For subtraction A - B = A + (-B), negate B so the sliding vector
        // represents -B and slides to A's tip correctly
        const bVec =
          operationType === 'sub'
            ? { x: -operandB.x, y: -operandB.y }
            : { x: operandB.x, y: operandB.y };
        const bLabel = operationType === 'sub' ? `-${operandB.name}` : operandB.name;
        engine.setTipToTailOperands({ x: operandA.x, y: operandA.y }, bVec, operandB.color, bLabel);
        engine.startTipToTailAnimation();
        setLerpMode('animating_slide');
      } else if (currentAnimType === 'matrix_transform' && operationType === 'matMulVec') {
        // Matrix transform: set source matrices to identity for interpolation
        const activeIdx = matrices.findIndex((m) => m.id === activeMatrixId);
        engine.setMatrixTransformSource(matrices, activeIdx >= 0 ? activeIdx : 0);
        // M·v result starts at the original vector position, not origin
        if (operandA) {
          engine.setMatrixTransformResultSource(newResults.length - 1, {
            x: operandA.x,
            y: operandA.y,
          });
        }
        engine.startAnimation();
        setLerpMode('animating');
      } else {
        // Default: origin → result
        engine.startAnimation();
        setLerpMode('animating');
      }
    },
    [vectors, matrices, computedResults, animationsEnabled]
  );

  const handleAddOperation = useCallback(
    (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => {
      const v1 = vectors.find((v) => v.id === v1Id);
      const v2 = vectors.find((v) => v.id === v2Id);
      if (!v1 || !v2) return;

      if (op === 'add') {
        addResultWithLerp2D(
          `${v1.name} + ${v2.name}`,
          vec2dAdd(v1, v2),
          getRandomColor(),
          'add',
          v1,
          v2
        );
      } else if (op === 'sub') {
        addResultWithLerp2D(
          `${v1.name} - ${v2.name}`,
          vec2dSub(v1, v2),
          getRandomColor(),
          'sub',
          v1,
          v2
        );
      } else if (op === 'dot') {
        const value = vec2dDot(v1, v2);
        setNumericResults((prev) => [
          ...prev,
          { id: crypto.randomUUID(), label: `${v1.name} · ${v2.name}`, value },
        ]);
      } else if (op === 'cross') {
        const value = vec2dCross(v1, v2);
        setNumericResults((prev) => [
          ...prev,
          { id: crypto.randomUUID(), label: `${v1.name} × ${v2.name}`, value },
        ]);
      }
    },
    [vectors, addResultWithLerp2D]
  );

  const handleScalarMultiply = useCallback(
    (vId: string, scalar: number) => {
      const v = vectors.find((vec) => vec.id === vId);
      if (!v) return;
      const result = vec2dScalarMul(v, scalar);
      addResultWithLerp2D(`${scalar} · ${v.name}`, result, '#1d4ed8', 'scalarMul');
    },
    [vectors, addResultWithLerp2D]
  );

  const handleClearResult = useCallback((id: string) => {
    setComputedResults((prev) => prev.filter((r) => r.id !== id));
    setNumericResults((prev) => prev.filter((r) => r.id !== id));
    lerpEngineRef.current.flush();
  }, []);

  const handleMatrixTransformVector = useCallback(
    (matrixId: string, vectorId: string) => {
      const matrix = matrices.find((m) => m.id === matrixId);
      const v = vectors.find((v) => v.id === vectorId);
      if (!matrix || !v) return;
      const result = transformPoint2D(matrix, { x: v.x, y: v.y });
      addResultWithLerp2D(`${matrix.name} · ${v.name}`, result, getRandomColor(), 'matMulVec', v);
    },
    [matrices, vectors, addResultWithLerp2D]
  );

  // ── Promote computed result → real vector (2D) ─────────────

  const promoteResultToVector = useCallback(
    (result: ComputedResult) => {
      if (vectors.length >= MAX_VECTORS) {
        console.warn('Maximum vector limit reached');
        return;
      }
      const idx = vectors.length;
      const newVector: Vector2D = {
        id: crypto.randomUUID(),
        name: nextVectorName(idx),
        x: result.vector.x,
        y: result.vector.y,
        color: result.color,
      };
      setVectors((prev) => [...prev, newVector]);
      handleClearResult(result.id);
    },
    [vectors.length, handleClearResult]
  );

  // ── 3D Operation handlers ──────────────────────────────────

  /** Helper: add a 3D computed result vector and trigger LERP animation from origin → result. */
  const addResultWithLerp3D = useCallback(
    (
      label: string,
      resultVec: { x: number; y: number; z: number },
      color: string,
      operationType: OperationType3D
    ) => {
      const engine = lerpEngineRef.current;

      const newId = crypto.randomUUID();
      const newResult: ComputedResult3D = {
        id: newId,
        label,
        vector: resultVec,
        color,
        operationType,
      };

      engine.setSource3D(vectors3D, matrices3D, computedResults3D);
      const newResults = [...computedResults3D, newResult];
      // Store result metadata in the engine so the render loop doesn't need
      // to wait for React state sync to build lerpResults from engine data.
      engine.setResultMeta3D(newResults);
      setComputedResults3D((prev) => [...prev, newResult]);
      engine.setTarget3D(vectors3D, matrices3D, newResults, newResults.length - 1);

      if (!animationsEnabled) {
        engine.setT(1);
        setLerpT(1);
        setLerpMode('idle');
        return;
      }

      engine.startAnimation();
      setLerpMode('animating');
    },
    [vectors3D, matrices3D, computedResults3D, animationsEnabled]
  );

  const handleAddOperation3D = useCallback(
    (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => {
      const v1 = vectors3D.find((v) => v.id === v1Id);
      const v2 = vectors3D.find((v) => v.id === v2Id);
      if (!v1 || !v2) return;

      if (op === 'add') {
        addResultWithLerp3D(`${v1.name} + ${v2.name}`, vec3dAdd(v1, v2), getRandomColor(), 'add');
      } else if (op === 'sub') {
        addResultWithLerp3D(`${v1.name} - ${v2.name}`, vec3dSub(v1, v2), getRandomColor(), 'sub');
      } else if (op === 'dot') {
        const value = vec3dDot(v1, v2);
        setNumericResults3D((prev) => [
          ...prev,
          { id: crypto.randomUUID(), label: `${v1.name} · ${v2.name}`, value },
        ]);
      } else if (op === 'cross') {
        addResultWithLerp3D(
          `${v1.name} × ${v2.name}`,
          vec3dCross(v1, v2),
          getRandomColor(),
          'cross3d'
        );
      }
    },
    [vectors3D, addResultWithLerp3D]
  );

  const handleScalarMultiply3D = useCallback(
    (vId: string, scalar: number) => {
      const v = vectors3D.find((vec) => vec.id === vId);
      if (!v) return;
      const result = vec3dScalarMul(v, scalar);
      addResultWithLerp3D(`${scalar} · ${v.name}`, result, '#1d4ed8', 'scalarMul');
    },
    [vectors3D, addResultWithLerp3D]
  );

  const handleClearResult3D = useCallback((id: string) => {
    setComputedResults3D((prev) => prev.filter((r) => r.id !== id));
    setNumericResults3D((prev) => prev.filter((r) => r.id !== id));
    lerpEngineRef.current.flush();
  }, []);

  const handleMatrixTransformVector3D = useCallback(
    (matrixId: string, vectorId: string) => {
      const matrix = matrices3D.find((m) => m.id === matrixId);
      const v = vectors3D.find((v) => v.id === vectorId);
      if (!matrix || !v) return;
      const result = transformPoint3D(matrix, { x: v.x, y: v.y, z: v.z });
      addResultWithLerp3D(`${matrix.name} · ${v.name}`, result, getRandomColor(), 'matMulVec3d');
    },
    [matrices3D, vectors3D, addResultWithLerp3D]
  );

  // ── Promote computed result → real vector (3D) ─────────────

  const promoteResultToVector3D = useCallback(
    (result: ComputedResult3D) => {
      const idx = vectors3D.length;
      const newVector: Vector3D = {
        id: crypto.randomUUID(),
        name: nextVectorName(idx),
        x: result.vector.x,
        y: result.vector.y,
        z: result.vector.z,
        color: result.color,
      };
      setVectors3D((prev) => [...prev, newVector]);
      handleClearResult3D(result.id);
    },
    [vectors3D.length, handleClearResult3D]
  );

  // ── Render ────────────────────────────────────────────────

  const is3D = renderMode === '3d';

  return (
    <div
      className="relative flex h-full w-full items-stretch overflow-hidden"
      style={{ overflow: 'hidden' }}
    >
      {/* Top Navigation Bar - Global Controls */}
      <TopBar
        renderMode={renderMode}
        onToggleRenderMode={toggleRenderMode}
        scale={viewport.scale}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetView={resetViewport}
        onToggleSidebar={() => setSidebarOpen(true)}
        is3D={is3D}
        animationsEnabled={animationsEnabled}
        onToggleAnimations={handleToggleAnimations}
      />

      {/* Sidebar */}
      <Sidebar
        renderMode={renderMode}
        onToggleRenderMode={toggleRenderMode}
        sidebarOpen={sidebarOpen}
        onSidebarClose={() => setSidebarOpen(false)}
        // 2D props
        vectors={vectors}
        matrices={matrices}
        activeMatrixId={activeMatrixId}
        hoveredVectorId={hoveredVectorId}
        computedResults={computedResults}
        numericResults={numericResults}
        viewport={viewport}
        onAddVector={addVector}
        onAddVectorWithCoords={addVectorWithCoords}
        onDeleteVector={deleteVector}
        onUpdateVector={updateVector}
        onUpdateVectorColor={updateVectorColor}
        onToggleVectorVisibility={toggleVectorVisibility}
        vectorLocks={vectorLocks}
        onToggleVectorLock={toggleVectorLock}
        onAddMatrix={addMatrix}
        onDeleteMatrix={deleteMatrix}
        onUpdateMatrix={updateMatrix}
        onToggleMatrixActive={toggleMatrixActive}
        onAddOperation={handleAddOperation}
        onScalarMultiply={handleScalarMultiply}
        onClearResult={handleClearResult}
        onMatrixTransform={handleMatrixTransformVector}
        onPromoteToVector={promoteResultToVector}
        // 3D props
        vectors3D={vectors3D}
        matrices3D={matrices3D}
        activeMatrixId3D={activeMatrixId3D}
        hoveredVectorId3D={hoveredVectorId3D}
        computedResults3D={computedResults3D}
        numericResults3D={numericResults3D}
        onAddVector3D={addVector3D}
        onAddVectorWithCoords3D={addVectorWithCoords3D}
        onDeleteVector3D={deleteVector3D}
        onUpdateVector3D={updateVector3D}
        onUpdateVectorColor3D={updateVectorColor3D}
        onToggleVectorVisibility3D={toggleVectorVisibility3D}
        onAddMatrix3D={addMatrix3D}
        onDeleteMatrix3D={deleteMatrix3D}
        onUpdateMatrix3D={updateMatrix3D}
        onToggleMatrixActive3D={toggleMatrixActive3D}
        onAddOperation3D={handleAddOperation3D}
        onScalarMultiply3D={handleScalarMultiply3D}
        onClearResult3D={handleClearResult3D}
        onMatrixTransform3D={handleMatrixTransformVector3D}
        onPromoteToVector3D={promoteResultToVector3D}
        visualizerStates={visualizerStates}
        onToggleVisualizer={toggleVisualizer}
        visualizerArgs={visualizerArgs}
        setVisualizerArgs={setVisualizerArgs}
        complexMapping={complexMapping}
        setComplexMapping={setComplexMapping}
      />

      <ExportBar
        vectors={vectors}
        matrices={matrices}
        vectors3D={vectors3D}
        matrices3D={matrices3D}
        renderMode={renderMode}
      />

      {/* Canvas area - fills entire space, renders behind the fixed TopBar */}
      <div
        ref={canvasContainerRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden"
        style={{ backgroundColor: theme.canvasBg }}
      >
        {!is3D ? (
          <CanvasRenderer
            vectors={vectors}
            matrices={matrices}
            activeMatrixId={activeMatrixId}
            viewport={viewport}
            computedResults={computedResults}
            onPointerInteraction={onPointerInteraction}
            onHoverChange={onHoverChange}
            canvasTheme={canvasTheme}
            visualizerStates={visualizerStates}
            visualizerArgs={visualizerArgs}
            complexMapping={complexMapping}
            eigenResult={eigenResult}
            svdResult={svdResult}
            gramSchmidtBasis={gramSchmidtBasis}
            lerpEngine={lerpEngine}
            lerpMode={lerpMode}
          />
        ) : (
          <ThreeRenderer
            ref={threeRendererRef}
            vectors={vectors3D}
            matrices={matrices3D}
            activeMatrixId={activeMatrixId3D}
            computedResults={computedResults3D}
            hoveredVectorId={hoveredVectorId3D}
            onHoverChange={onHoverChange3D}
            onDragVector={updateVector3D}
            canvasTheme={canvasTheme}
            visualizerStates={visualizerStates}
            visualizerArgs={visualizerArgs}
            lerpEngine={lerpEngine}
          />
        )}
        {animationsEnabled && (
          <PlaybackBar
            t={lerpT}
            mode={lerpMode}
            animationType={animationType}
            onTChange={handleLerpTChange}
            onPlay={handleLerpPlay}
            onPause={handleLerpPause}
            onRewind={handleLerpRewind}
            onAnimationTypeChange={handleAnimationTypeChange}
            canvasTheme={canvasTheme}
          />
        )}
      </div>
    </div>
  );
}
