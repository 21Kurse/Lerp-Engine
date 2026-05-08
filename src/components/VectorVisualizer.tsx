'use client';

import { useState, useRef, useCallback, useMemo } from 'react';
import { Menu } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTheme } from '../lib/ThemeContext';
import type { CanvasTheme } from '../lib/renderer/types';
import { eigenDecomposition } from '../lib/math/matrix2x2';
import { orthonormalize } from '../lib/math/gram-schmidt';
import { svd2x2 } from '../lib/math/svd';
import type { ThreeRendererHandle } from './ThreeRenderer';
import { Sidebar } from './Sidebar/Sidebar';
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

// Dynamically import renderers to avoid SSR issues
const CanvasRenderer = dynamic(() => import('./CanvasRenderer'), { ssr: false });
const ThreeRenderer = dynamic(() => import('./ThreeRenderer'), { ssr: false });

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
  const letters = '6789ABCDEF'; // Bright colors
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * letters.length)];
  }
  return color;
};

// ── Component ─────────────────────────────────────────────────

export default function VectorVisualizer() {
  // ── Mode state ─────────────────────────────────────────────
  const [renderMode, setRenderMode] = useState<RenderMode>('2d');

  // ── 2D State ───────────────────────────────────────────────
  const [vectors, setVectors] = useState<Vector2D[]>([
    { id: '1', name: nextVectorName(0), x: 3, y: 4.6, color: VECTOR_COLORS[0] },
    { id: '2', name: nextVectorName(1), x: -0.77, y: 2.2, color: VECTOR_COLORS[1] },
  ]);
  const [matrices, setMatrices] = useState<Matrix2x2[]>([]);
  const [activeMatrixId, setActiveMatrixId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ originX: 300, originY: 300, scale: 60 });
  const [hoveredVectorId, setHoveredVectorId] = useState<string | null>(null);
  const [computedResults, setComputedResults] = useState<ComputedResult[]>([]);
  const [numericResults, setNumericResults] = useState<NumericResult[]>([]);

  // ── 3D State ───────────────────────────────────────────────
  const [vectors3D, setVectors3D] = useState<Vector3D[]>([
    { id: '1', name: nextVectorName(0), x: 3, y: 4.6, z: 0, color: VECTOR_COLORS[0] },
    { id: '2', name: nextVectorName(1), x: -0.77, y: 2.2, z: 0, color: VECTOR_COLORS[1] },
  ]);
  const [matrices3D, setMatrices3D] = useState<Matrix3x3[]>([]);
  const [activeMatrixId3D, setActiveMatrixId3D] = useState<string | null>(null);
  const [hoveredVectorId3D, setHoveredVectorId3D] = useState<string | null>(null);
  const [computedResults3D, setComputedResults3D] = useState<ComputedResult3D[]>([]);
  const [numericResults3D, setNumericResults3D] = useState<NumericResult[]>([]);

  // Ref for canvas dimensions (used by zoom in/out)
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Mobile sidebar drawer state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Visibility toggles
  const [visualizerStates, setVisualizerStates] = useState<Record<string, boolean>>({
    transformedGrid: false,
    eigenvectors: false,
    basisVectors: false,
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
  }, []);

  const updateVector = useCallback((id: string, x: number, y: number) => {
    setVectors((prev) => prev.map((v) => (v.id === id ? { ...v, x, y } : v)));
  }, []);

  const updateVectorColor = useCallback((id: string, color: string) => {
    setVectors((prev) => prev.map((v) => (v.id === id ? { ...v, color } : v)));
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
  }, []);

  const updateMatrix = useCallback((id: string, a: number, b: number, c: number, d: number) => {
    setMatrices((prev) => prev.map((m) => (m.id === id ? { ...m, a, b, c, d } : m)));
  }, []);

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
  }, []);

  const updateVector3D = useCallback((id: string, x: number, y: number, z: number) => {
    setVectors3D((prev) => prev.map((v) => (v.id === id ? { ...v, x, y, z } : v)));
  }, []);

  const updateVectorColor3D = useCallback((id: string, color: string) => {
    setVectors3D((prev) => prev.map((v) => (v.id === id ? { ...v, color } : v)));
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
    },
    []
  );

  const toggleMatrixActive3D = useCallback((id: string) => {
    setActiveMatrixId3D((prev) => (prev === id ? null : id));
  }, []);

  // ── Pointer interaction (2D only — 3D handles drag internally) ──

  const onPointerInteraction = useCallback((type: 'drag' | 'pan', data: any) => {
    if (type === 'drag') {
      const { vectorId, x, y } = data;
      if (vectorId !== undefined && x !== undefined && y !== undefined) {
        setVectors((prev) => prev.map((v) => (v.id === vectorId ? { ...v, x, y } : v)));
      }
    } else if (type === 'pan') {
      const vp = data.viewport;
      if (vp) setViewport(vp);
    }
  }, []);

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

  // ── Hover change ───────────────────────────────────────────

  const onHoverChange = useCallback((vectorId: string | null) => {
    setHoveredVectorId(vectorId);
  }, []);

  const onHoverChange3D = useCallback((vectorId: string | null) => {
    setHoveredVectorId3D(vectorId);
  }, []);

  // ── 2D Operation handlers ──────────────────────────────────

  const handleAddOperation = useCallback(
    (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => {
      const v1 = vectors.find((v) => v.id === v1Id);
      const v2 = vectors.find((v) => v.id === v2Id);
      if (!v1 || !v2) return;

      if (op === 'add') {
        const result = vec2dAdd(v1, v2);
        setComputedResults((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} + ${v2.name}`,
            vector: result,
            color: getRandomColor(),
            operationType: 'add',
          },
        ]);
      } else if (op === 'sub') {
        const result = vec2dSub(v1, v2);
        setComputedResults((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} - ${v2.name}`,
            vector: result,
            color: getRandomColor(),
            operationType: 'sub',
          },
        ]);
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
    [vectors]
  );

  const handleScalarMultiply = useCallback(
    (vId: string, scalar: number) => {
      const v = vectors.find((vec) => vec.id === vId);
      if (!v) return;
      const result = vec2dScalarMul(v, scalar);
      setComputedResults((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          label: `${scalar} · ${v.name}`,
          vector: result,
          color: '#1d4ed8',
          operationType: 'scalarMul',
        },
      ]);
    },
    [vectors]
  );

  const handleClearResult = useCallback((id: string) => {
    setComputedResults((prev) => prev.filter((r) => r.id !== id));
    setNumericResults((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleMatrixTransformVector = useCallback(
    (matrixId: string, vectorId: string) => {
      const matrix = matrices.find((m) => m.id === matrixId);
      const v = vectors.find((v) => v.id === vectorId);
      if (!matrix || !v) return;
      const result = transformPoint2D(matrix, { x: v.x, y: v.y });
      setComputedResults((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          label: `${matrix.name} · ${v.name}`,
          vector: result,
          color: getRandomColor(),
          operationType: 'matMulVec',
        },
      ]);
    },
    [matrices, vectors]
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
    },
    [vectors.length]
  );

  // ── 3D Operation handlers ──────────────────────────────────

  const handleAddOperation3D = useCallback(
    (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => {
      const v1 = vectors3D.find((v) => v.id === v1Id);
      const v2 = vectors3D.find((v) => v.id === v2Id);
      if (!v1 || !v2) return;

      if (op === 'add') {
        const result = vec3dAdd(v1, v2);
        setComputedResults3D((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} + ${v2.name}`,
            vector: result,
            color: getRandomColor(),
            operationType: 'add',
          },
        ]);
      } else if (op === 'sub') {
        const result = vec3dSub(v1, v2);
        setComputedResults3D((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} - ${v2.name}`,
            vector: result,
            color: getRandomColor(),
            operationType: 'sub',
          },
        ]);
      } else if (op === 'dot') {
        const value = vec3dDot(v1, v2);
        setNumericResults3D((prev) => [
          ...prev,
          { id: crypto.randomUUID(), label: `${v1.name} · ${v2.name}`, value },
        ]);
      } else if (op === 'cross') {
        // In 3D, cross product returns a VECTOR (not scalar)
        const result = vec3dCross(v1, v2);
        setComputedResults3D((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} × ${v2.name}`,
            vector: result,
            color: getRandomColor(),
            operationType: 'cross3d',
          },
        ]);
      }
    },
    [vectors3D]
  );

  const handleScalarMultiply3D = useCallback(
    (vId: string, scalar: number) => {
      const v = vectors3D.find((vec) => vec.id === vId);
      if (!v) return;
      const result = vec3dScalarMul(v, scalar);
      setComputedResults3D((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          label: `${scalar} · ${v.name}`,
          vector: result,
          color: '#1d4ed8',
          operationType: 'scalarMul',
        },
      ]);
    },
    [vectors3D]
  );

  const handleClearResult3D = useCallback((id: string) => {
    setComputedResults3D((prev) => prev.filter((r) => r.id !== id));
    setNumericResults3D((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleMatrixTransformVector3D = useCallback(
    (matrixId: string, vectorId: string) => {
      const matrix = matrices3D.find((m) => m.id === matrixId);
      const v = vectors3D.find((v) => v.id === vectorId);
      if (!matrix || !v) return;
      const result = transformPoint3D(matrix, { x: v.x, y: v.y, z: v.z });
      setComputedResults3D((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          label: `${matrix.name} · ${v.name}`,
          vector: result,
          color: getRandomColor(),
          operationType: 'matMulVec3d',
        },
      ]);
    },
    [matrices3D, vectors3D]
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
    },
    [vectors3D.length]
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
            eigenResult={eigenResult}
            svdResult={svdResult}
            gramSchmidtBasis={gramSchmidtBasis}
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
            canvasTheme={canvasTheme}
            visualizerStates={visualizerStates}
            visualizerArgs={visualizerArgs}
          />
        )}
      </div>
    </div>
  );
}
