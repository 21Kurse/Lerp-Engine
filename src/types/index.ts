// ── Vector2D ───────────────────────────────────────────────
export interface Vector2D {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

// ── Matrix2x2 ──────────────────────────────────────────────
export interface Matrix2x2 {
  readonly id: string;
  readonly name: string;
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly color: string;
}

// ── Viewport ───────────────────────────────────────────────
export interface Viewport {
  originX: number;
  originY: number;
  scale: number;
}

// ── ComputedResult ─────────────────────────────────────────
export interface ComputedResult {
  id: string;
  label: string; // e.g. "a + b"
  vector: { x: number; y: number };
  color: string;
  operationType: 'add' | 'sub' | 'scalarMul';
}

// ── NumericResult ──────────────────────────────────────────
export interface NumericResult {
  id: string;
  label: string; // e.g. "a · b"
  value: number;
}

// ── Eigenvalue/Eigenvector types ───────────────────────────
export interface EigenPair {
  value: number;
  vector: { x: number; y: number };
}

export interface ComplexEigenPair {
  valueReal: number;
  valueImag: number;
}

export interface EigenResult {
  real: EigenPair[];
  complex: ComplexEigenPair[];
}

// ── Constants ──────────────────────────────────────────────
export const VECTOR_COLORS = ['#ff6b6b', '#4ecdc4', '#ffd93d', '#a78bfa', '#f97316', '#22d3ee'];
export const MATRIX_COLORS = ['#8b5cf6', '#06b6d4', '#f59e0b', '#10b981'];

// ── Helpers ────────────────────────────────────────────────

/**
 * Returns a lowercase letter for vector naming.
 * Cycles through a..h and wraps.
 */
export function nextVectorName(index: number): string {
  const charCode = 97 + ((index % 8) + 8) % 8; // 'a' = 97, cycle of 8
  return String.fromCharCode(charCode);
}

/**
 * Returns an uppercase letter for matrix naming.
 * Cycles through A..D and wraps.
 */
export function nextMatrixName(index: number): string {
  const charCode = 65 + ((index % 4) + 4) % 4; // 'A' = 65, cycle of 4
  return String.fromCharCode(charCode);
}
