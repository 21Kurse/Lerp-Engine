'use client';

import { useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Sidebar } from './Sidebar/Sidebar';
import type {
  Vector2D,
  Matrix2x2,
  Viewport,
  ComputedResult,
  NumericResult,
} from '../types/index';
import { VECTOR_COLORS, MATRIX_COLORS, nextVectorName, nextMatrixName } from '../types/index';
import { add, sub, scalarMul, dot, cross } from '../lib/math/vector2d';
import { zoomToward } from '../lib/math/viewport';

// Dynamically import CanvasRenderer to avoid SSR issues with canvas
const CanvasRenderer = dynamic(() => import('./CanvasRenderer'), { ssr: false });

export default function VectorVisualizer() {
  // ── State ────────────────────────────────────────────────
  const [vectors, setVectors] = useState<Vector2D[]>([
    { id: '1', name: nextVectorName(0), x: 3, y: 4, color: VECTOR_COLORS[0] },
    { id: '2', name: nextVectorName(1), x: -2, y: 1, color: VECTOR_COLORS[1] },
  ]);
  const [matrices, setMatrices] = useState<Matrix2x2[]>([]);
  const [activeMatrixId, setActiveMatrixId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ originX: 300, originY: 300, scale: 60 });
  const [hoveredVectorId, setHoveredVectorId] = useState<string | null>(null);
  const [computedResults, setComputedResults] = useState<ComputedResult[]>([]);
  const [numericResults, setNumericResults] = useState<NumericResult[]>([]);

  // Ref for canvas dimensions (used by zoom in/out)
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // ── Vector CRUD ──────────────────────────────────────────

  const addVector = useCallback(() => {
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

  const deleteVector = useCallback((id: string) => {
    setVectors((prev) => prev.filter((v) => v.id !== id));
    setComputedResults((prev) => prev.filter((r) => !r.label.includes(id)));
  }, []);

  const updateVector = useCallback((id: string, x: number, y: number) => {
    setVectors((prev) =>
      prev.map((v) => (v.id === id ? { ...v, x, y } : v))
    );
  }, []);

  // ── Matrix CRUD ──────────────────────────────────────────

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

  const updateMatrix = useCallback(
    (id: string, a: number, b: number, c: number, d: number) => {
      setMatrices((prev) =>
        prev.map((m) => (m.id === id ? { ...m, a, b, c, d } : m))
      );
    },
    []
  );

  const toggleMatrixActive = useCallback((id: string) => {
    setActiveMatrixId((prev) => (prev === id ? null : id));
  }, []);

  // ── Pointer interaction ──────────────────────────────────

  const onPointerInteraction = useCallback(
    (type: 'drag' | 'pan', data: any) => {
      if (type === 'drag') {
        const { vectorId, x, y } = data;
        if (vectorId !== undefined && x !== undefined && y !== undefined) {
          setVectors((prev) =>
            prev.map((v) =>
              v.id === vectorId ? { ...v, x, y } : v
            )
          );
        }
      } else if (type === 'pan') {
        const vp = data.viewport;
        if (vp) {
          setViewport(vp);
        }
      }
    },
    []
  );

  // ── Zoom / Viewport ──────────────────────────────────────

  const zoomIn = useCallback(() => {
    // Use viewport origin as center of canvas for zoom target
    setViewport((prev) =>
      zoomToward(prev, 1.3, prev.originX, prev.originY)
    );
  }, []);

  const zoomOut = useCallback(() => {
    setViewport((prev) =>
      zoomToward(prev, 1 / 1.3, prev.originX, prev.originY)
    );
  }, []);

  const resetViewport = useCallback(() => {
    if (canvasContainerRef.current) {
      const rect = canvasContainerRef.current.getBoundingClientRect();
      setViewport({ originX: rect.width / 2, originY: rect.height / 2, scale: 60 });
    } else {
      setViewport({ originX: 300, originY: 300, scale: 60 });
    }
  }, []);

  // ── Hover change ─────────────────────────────────────────

  const onHoverChange = useCallback((vectorId: string | null) => {
    setHoveredVectorId(vectorId);
  }, []);

  // ── Operation handlers ───────────────────────────────────

  const handleAddOperation = useCallback(
    (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => {
      const v1 = vectors.find((v) => v.id === v1Id);
      const v2 = vectors.find((v) => v.id === v2Id);
      if (!v1 || !v2) return;

      if (op === 'add') {
        const result = add(v1, v2);
        setComputedResults((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} + ${v2.name}`,
            vector: result,
            color: v1.color + 'aa',
            operationType: 'add',
          },
        ]);
      } else if (op === 'sub') {
        const result = sub(v1, v2);
        setComputedResults((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} - ${v2.name}`,
            vector: result,
            color: v1.color + 'aa',
            operationType: 'sub',
          },
        ]);
      } else if (op === 'dot') {
        const value = dot(v1, v2);
        setNumericResults((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} · ${v2.name}`,
            value,
          },
        ]);
      } else if (op === 'cross') {
        const value = cross(v1, v2);
        setNumericResults((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            label: `${v1.name} × ${v2.name}`,
            value,
          },
        ]);
      }
    },
    [vectors]
  );

  const handleScalarMultiply = useCallback(
    (vId: string, scalar: number) => {
      const v = vectors.find((vec) => vec.id === vId);
      if (!v) return;
      const result = scalarMul(v, scalar);
      setComputedResults((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          label: `${scalar} · ${v.name}`,
          vector: result,
          color: v.color + 'aa',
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

  // ── Render ───────────────────────────────────────────────

  return (
    <div className="flex h-full w-full" style={{ overflow: 'hidden' }}>
      {/* Sidebar */}
      <Sidebar
        vectors={vectors}
        matrices={matrices}
        activeMatrixId={activeMatrixId}
        hoveredVectorId={hoveredVectorId}
        computedResults={computedResults}
        numericResults={numericResults}
        viewport={viewport}
        onAddVector={addVector}
        onDeleteVector={deleteVector}
        onUpdateVector={updateVector}
        onAddMatrix={addMatrix}
        onDeleteMatrix={deleteMatrix}
        onUpdateMatrix={updateMatrix}
        onToggleMatrixActive={toggleMatrixActive}
        onAddOperation={handleAddOperation}
        onScalarMultiply={handleScalarMultiply}
        onClearResult={handleClearResult}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetViewport={resetViewport}
      />

      {/* Canvas area */}
      <div ref={canvasContainerRef} className="flex-1 h-full">
        <CanvasRenderer
          vectors={vectors}
          matrices={matrices}
          activeMatrixId={activeMatrixId}
          viewport={viewport}
          computedResults={computedResults}
          onPointerInteraction={onPointerInteraction}
          onHoverChange={onHoverChange}
        />
      </div>
    </div>
  );
}
