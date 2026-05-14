/**
 * Pure 2x2 matrix math utilities.
 * All functions accept and return plain { a, b, c, d } objects for composability.
 *
 * Matrix layout: [a b]
 * [c d]
 */

import type { EigenPair, ComplexEigenPair } from '../../types/index';
import { normalize } from './vector2d';

type Mat = { a: number; b: number; c: number; d: number };
type Pt = { x: number; y: number };

/** Compute the determinant of a 2x2 matrix. */
export function determinant(m: Mat): number {
  return m.a * m.d - m.b * m.c;
}

/** Return the two column basis vectors e1 and e2 of the matrix. */
export function basisVectors(m: Mat): { e1: Pt; e2: Pt } {
  return {
    e1: { x: m.a, y: m.c },
    e2: { x: m.b, y: m.d },
  };
}

/** Transform a point through the matrix. */
export function transformPoint(m: Mat, p: Pt): Pt {
  return {
    x: m.a * p.x + m.b * p.y,
    y: m.c * p.x + m.d * p.y,
  };
}

/** Return the 2x2 identity matrix. */
export function identityMatrix(): Mat {
  return { a: 1, b: 0, c: 0, d: 1 };
}

/** Compute the inverse of a 2x2 matrix. Returns null if singular. */
export function inverse(m: Mat): Mat | null {
  const det = determinant(m);
  if (Math.abs(det) < 1e-10) return null;
  return {
    a: m.d / det,
    b: -m.b / det,
    c: -m.c / det,
    d: m.a / det,
  };
}

/**
 * Eigen-decomposition of a 2x2 real matrix.
 * Returns arrays of real eigenpairs and complex eigenvalue pairs.
 */
export function eigenDecomposition(m: Mat): {
  real: EigenPair[];
  complex: ComplexEigenPair[];
} {
  const trace = m.a + m.d;
  const det = determinant(m);
  const discriminant = trace * trace - 4 * det;

  // Relative epsilon for numerical stability
  const eps = Math.max(1e-10, Math.max(Math.abs(m.a), Math.abs(m.d)) * 1e-10);

  if (discriminant >= 0) {
    const sqrtDisc = Math.sqrt(discriminant);
    const lambda1 = (trace + sqrtDisc) / 2;
    const lambda2 = (trace - sqrtDisc) / 2;

    function eigenvectorFor(lambda: number): Pt {
      // Solve (A - lambda*I) v = 0.
      // If b != 0, use v = { x: b, y: lambda - a }.
      if (Math.abs(m.b) > eps) {
        return normalize({ x: m.b, y: lambda - m.a });
      }
      // If c != 0, use v = { x: lambda - d, y: c }.
      if (Math.abs(m.c) > eps) {
        return normalize({ x: lambda - m.d, y: m.c });
      }
      // Diagonal matrix (b === 0 && c === 0):
      // Check for repeated eigenvalue (e.g. identity or zero matrix).
      if (Math.abs(lambda1 - lambda2) < eps) {
        // Degenerate case: any basis works. Return consistent basis.
        return { x: 1, y: 0 };
      }
      // Distinct eigenvalues on a diagonal matrix.
      if (Math.abs(m.a - lambda) < eps) {
        return { x: 1, y: 0 };
      }
      return { x: 0, y: 1 };
    }

    const pairs: EigenPair[] = [];
    pairs.push({ value: lambda1, vector: eigenvectorFor(lambda1) });

    // Only add the second eigenpair if it's distinct.
    if (Math.abs(lambda1 - lambda2) >= eps) {
      pairs.push({ value: lambda2, vector: eigenvectorFor(lambda2) });
    }

    return { real: pairs, complex: [] };
  }

  // Complex conjugate eigenvalues.
  return {
    real: [],
    complex: [
      {
        valueReal: trace / 2,
        valueImag: Math.sqrt(-discriminant) / 2,
      },
    ],
  };
}
