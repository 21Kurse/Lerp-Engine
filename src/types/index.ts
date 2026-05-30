// ── Vector2D ───────────────────────────────────────────────
export interface Vector2D {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly visible?: boolean;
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
export type AnimationType = 'origin_to_result' | 'tip_to_tail' | 'matrix_transform';

export type OperationType = 'add' | 'sub' | 'scalarMul' | 'matMulVec';
export type OperationType3D = OperationType | 'cross3d' | 'matMulVec3d';

export interface ComputedResult {
  id: string;
  label: string; // e.g. "a + b"
  vector: { x: number; y: number };
  color: string;
  operationType: OperationType;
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

// ── Vector3D ───────────────────────────────────────────────
export interface Vector3D {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly color: string;
  readonly visible?: boolean;
}

// ── Matrix3x3 ──────────────────────────────────────────────
export interface Matrix3x3 {
  readonly id: string;
  readonly name: string;
  readonly m00: number;
  readonly m01: number;
  readonly m02: number;
  readonly m10: number;
  readonly m11: number;
  readonly m12: number;
  readonly m20: number;
  readonly m21: number;
  readonly m22: number;
  readonly color: string;
}

// ── ComputedResult3D ───────────────────────────────────────
export interface ComputedResult3D {
  id: string;
  label: string;
  vector: { x: number; y: number; z: number };
  color: string;
  operationType: OperationType3D;
}

// ── Eigenvalue/Eigenvector types (3D) ──────────────────────
export interface EigenPair3D {
  value: number;
  vector: { x: number; y: number; z: number };
}

export interface EigenResult3D {
  real: EigenPair3D[];
  complex: ComplexEigenPair[];
}

// ── Render Mode ────────────────────────────────────────────
export type RenderMode = '2d' | '3d';

// ── Constants ──────────────────────────────────────────────
export const VECTOR_COLORS = ['#ff6b6b', '#4ecdc4', '#ffd93d', '#a78bfa', '#f97316', '#22d3ee'];
export const MATRIX_COLORS = ['#a855f7', '#0ea5e9', '#f59e0b', '#10b981'];

// ── Limits ─────────────────────────────────────────────────
export const MAX_VECTORS = 20;
export const MAX_MATRICES = 10;
export const MAX_RESULTS = 50;

// ── Vector Locks ──────────────────────────────────────────
export type VectorLockProperty = 'x' | 'y' | 'z' | 'norm' | 'angle';

/** Maps vector ID → set of locked property names */
export type VectorLocks = Record<string, Set<VectorLockProperty>>;

// ── Helpers ────────────────────────────────────────────────

/**
 * Returns a subscript-indexed vector name: v₁, v₂, …, v₂₀.
 * Uses Unicode subscript digits for clean, minimal display.
 */
export function nextVectorName(index: number): string {
  const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
  const n = index + 1; // 1-based
  const sub = String(n)
    .split('')
    .map((ch) => SUBSCRIPT_DIGITS[Number(ch)])
    .join('');
  return `v${sub}`;
}

/**
 * Returns an uppercase letter for matrix naming.
 * Cycles through A..Z and wraps.
 */
export function nextMatrixName(index: number): string {
  const charCode = 65 + (((index % 26) + 26) % 26); // 'A' = 65, cycle of 26
  return String.fromCharCode(charCode);
}
