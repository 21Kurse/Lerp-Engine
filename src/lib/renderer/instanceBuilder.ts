import type { RenderState } from './types';
import {
  basisVectors,
  eigenDecomposition,
  transformPoint,
  determinant as matrixDeterminant,
} from '../math/matrix2x2';
import { svd2x2 } from '../math/svd';
import { orthonormalize } from '../math/gram-schmidt';

// ---------------------------------------------------------------------------
// Convert RenderState → InstanceData[] for GPU instanced rendering.
// ---------------------------------------------------------------------------

/** One arrow instance for batched GPU rendering. */
export interface InstanceData {
  tail: { x: number; y: number };
  head: { x: number; y: number };
  color: { r: number; g: number; b: number; a: number };
  headSize: number;
  dashed: number;
  labelOffset: number;
  labelText: string;
}

function hexToRgba(hex: string): { r: number; g: number; b: number; a: number } {
  const h = hex.replace('#', '');
  const bigint = parseInt(h, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r: r / 255, g: g / 255, b: b / 255, a: 1 };
}

function colorToRgba(color: string): { r: number; g: number; b: number; a: number } {
  if (color.startsWith('#')) return hexToRgba(color);
  // fallback: assume rgb(r,g,b) or rgba(r,g,b,a)
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (m) {
    return {
      r: parseInt(m[1], 10) / 255,
      g: parseInt(m[2], 10) / 255,
      b: parseInt(m[3], 10) / 255,
      a: m[4] ? parseFloat(m[4]) : 1,
    };
  }
  return { r: 1, g: 1, b: 1, a: 1 };
}

function pushArrow(
  out: InstanceData[],
  tail: { x: number; y: number },
  head: { x: number; y: number },
  color: { r: number; g: number; b: number; a: number },
  headSize = 10,
  dashed = 0
): void {
  out.push({
    tail,
    head,
    color,
    headSize,
    dashed,
    labelOffset: 0,
    labelText: '',
  });
}

// ---------------------------------------------------------------------------
// Build all GPU instances from the current RenderState.
// ---------------------------------------------------------------------------
export function buildInstances(state: RenderState): InstanceData[] {
  const instances: InstanceData[] = [];

  // ── 1. User vectors (origin → head) ──────────────────────────────
  for (const v of state.vectors) {
    if ((v as any).visible === false) continue;
    pushArrow(instances, { x: 0, y: 0 }, { x: v.x, y: v.y }, colorToRgba(v.color), 10);
  }

  // ── 2. Computed result vectors ─────────────────────────────────
  if (state.computedResults) {
    for (const cr of state.computedResults) {
      const col = colorToRgba(cr.color);
      col.a = 0.67; // semi-transparent like Canvas2D overlay
      pushArrow(instances, { x: 0, y: 0 }, cr.vector, col, 10);
    }
  }

  // ── 3. Extra transient drawables (e.g. sliding tip-to-tail) ──────
  if (state.extraDrawables) {
    for (const ed of state.extraDrawables) {
      const col = colorToRgba(ed.color + 'cc');
      if (ed.opacity !== undefined) col.a *= ed.opacity;
      pushArrow(instances, ed.tail, ed.head, col, 10, ed.dashed ? 1 : 0);
    }
  }

  // ── 4. Basis vectors (if an active matrix exists) ──────────────
  const matrix = resolveMatrix(state);
  if (matrix) {
    const { e1, e2 } = basisVectors(matrix);
    pushArrow(instances, { x: 0, y: 0 }, e1, { r: 1, g: 0.2, b: 0.2, a: 1 }, 10);
    pushArrow(instances, { x: 0, y: 0 }, e2, { r: 0.2, g: 0.2, b: 1, a: 1 }, 10);
  }

  // ── 5. Eigenvectors ────────────────────────────────────────────
  if (state.eigenResult?.real && state.eigenResult.real.length > 0) {
    for (const pair of state.eigenResult.real) {
      const v = pair.vector;
      pushArrow(instances, { x: 0, y: 0 }, { x: v.x, y: v.y }, { r: 0, g: 0.8, b: 0, a: 1 }, 10);
    }
  }

  // ── 6. SVD (singular vectors) ──────────────────────────────────
  if (state.svdResult) {
    const { U, Vt } = state.svdResult;
    // U columns (left singular vectors) as red arrows
    pushArrow(instances, { x: 0, y: 0 }, { x: U.a, y: U.c }, { r: 1, g: 0.2, b: 0.2, a: 1 }, 10);
    pushArrow(instances, { x: 0, y: 0 }, { x: U.b, y: U.d }, { r: 1, g: 0.2, b: 0.2, a: 0.6 }, 10);
    // Vt rows (right singular vectors transposed) as blue arrows
    pushArrow(instances, { x: 0, y: 0 }, { x: Vt.a, y: Vt.c }, { r: 0.2, g: 0.2, b: 1, a: 1 }, 10);
    pushArrow(
      instances,
      { x: 0, y: 0 },
      { x: Vt.b, y: Vt.d },
      { r: 0.2, g: 0.2, b: 1, a: 0.6 },
      10
    );
  }

  // ── 7. Gram-Schmidt orthonormal basis ───────────────────────────
  if (state.gramSchmidtBasis && state.gramSchmidtBasis.length >= 2) {
    const b = state.gramSchmidtBasis;
    pushArrow(
      instances,
      { x: 0, y: 0 },
      { x: b[0].x, y: b[0].y },
      { r: 1, g: 0.5, b: 0, a: 1 },
      10
    );
    pushArrow(
      instances,
      { x: 0, y: 0 },
      { x: b[1].x, y: b[1].y },
      { r: 0, g: 0.5, b: 1, a: 1 },
      10
    );
  }

  // ── 8. Kernel / Image (basis arrows from the active matrix) ──────
  // Represented by the matrix's basis vectors already drawn above.
  // Additional kernel dashed arrows could be added here if needed.

  // ── 9. Least-squares residuals ─────────────────────────────────
  // These are drawn as dashed perpendicular segments; for simplicity
  // we skip them in the instanced path and leave them on Canvas2D.

  return instances;
}

// ---------------------------------------------------------------------------
// Helper: same resolveMatrix used by layers.ts
// ---------------------------------------------------------------------------
function resolveMatrix(state: RenderState) {
  if (state.activeMatrixId) {
    return state.matrices.find((m) => m.id === state.activeMatrixId);
  }
  return state.matrices.length > 0 ? state.matrices[0] : undefined;
}
