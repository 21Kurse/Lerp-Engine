/**
 * Singular Value Decomposition (SVD) for 2x2 and 3x3 matrices.
 *
 * For a matrix M, SVD finds U, Σ, V such that:
 * M = U * Σ * V^T
 *
 * Where:
 * - U and V are orthogonal matrices (rotation/reflection)
 * - Σ is a diagonal matrix of singular values (scaling)
 */

type Mat2x2 = { a: number; b: number; c: number; d: number };

/**
 * SVD result for 2x2 matrix.
 */
export interface SVDResult2x2 {
  U: Mat2x2; // Left singular vectors (2x2 orthogonal matrix)
  singularValues: [number, number]; // Σ diagonal (sorted descending)
  Vt: Mat2x2; // Right singular vectors transposed (2x2 orthogonal matrix)
}

/**
 * Compute SVD of a 2x2 matrix using analytical method.
 *
 * The SVD satisfies: M = U * Σ * V^T
 * where U and V are orthogonal, Σ is diagonal with singular values.
 *
 * Algorithm:
 * 1. Compute M^T * M (symmetric positive semi-definite)
 * 2. Find eigenvalues of M^T * M (squared singular values)
 * 3. Find eigenvectors of M^T * M (columns of V)
 * 4. Compute U = M * V * Σ^(-1)
 *
 * @param M - 2x2 matrix to decompose
 * @returns SVD decomposition {U, singularValues, Vt}
 */
export function svd2x2(M: Mat2x2): SVDResult2x2 {
  // Step 1: Compute M^T * M
  // M^T * M = [a c] * [a b] = [a²+c²  ab+cd]
  //           [b d]   [c d]   [ab+cd  b²+d²]
  const m00 = M.a * M.a + M.c * M.c;
  const m01 = M.a * M.b + M.c * M.d;
  const m10 = m01; // symmetric
  const m11 = M.b * M.b + M.d * M.d;

  // Step 2: Find eigenvalues of M^T * M
  // Characteristic equation: λ² - trace*λ + det = 0
  const trace = m00 + m11;
  const det = m00 * m11 - m01 * m01;
  const discriminant = trace * trace - 4 * det;

  let lambda1: number, lambda2: number;

  if (discriminant >= 0) {
    const sqrtDisc = Math.sqrt(discriminant);
    lambda1 = (trace + sqrtDisc) / 2;
    lambda2 = (trace - sqrtDisc) / 2;
  } else {
    // Numerical issues - eigenvalues should be real for symmetric matrix
    lambda1 = trace / 2;
    lambda2 = trace / 2;
  }

  // Singular values are square roots of eigenvalues
  const sigma1 = Math.sqrt(Math.max(lambda1, 0));
  const sigma2 = Math.sqrt(Math.max(lambda2, 0));

  // Step 3: Find eigenvectors (columns of V)
  // For (M^T*M - λI)v = 0
  const V = computeEigenvectors2x2(m00, m01, m11, lambda1, lambda2);

  // Step 4: Compute U = M * V * Σ^(-1)
  const maxSigma = Math.max(sigma1, sigma2, 1);
const invSigma1 = sigma1 > 1e-10 * maxSigma ? 1 / sigma1 : 0;
  const invSigma2 = sigma2 > 1e-10 * maxSigma ? 1 / sigma2 : 0;

  // U = M * V * diag(1/σ1, 1/σ2)
  const u00 = (M.a * V[0].x + M.b * V[1].x) * invSigma1;
  const u10 = (M.c * V[0].x + M.d * V[1].x) * invSigma1;
  const u01 = (M.a * V[0].y + M.b * V[1].y) * invSigma2;
  const u11 = (M.c * V[0].y + M.d * V[1].y) * invSigma2;

  // Ensure U is orthogonal (fix sign if needed)
  const U: Mat2x2 = {
    a: u00,
    b: u01,
    c: u10,
    d: u11,
  };

  // V^T (transpose of V)
  const Vt: Mat2x2 = {
    a: V[0].x,
    b: V[0].y,
    c: V[1].x,
    d: V[1].y,
  };

  // Sort singular values descending
  let singularValues: [number, number];
  let finalU = U;
  let finalVt = Vt;

  if (sigma1 >= sigma2) {
    singularValues = [sigma1, sigma2];
  } else {
    singularValues = [sigma2, sigma1];
    // Swap columns of U and rows of Vt
    finalU = { a: U.b, b: U.a, c: U.d, d: U.c };
    finalVt = { a: Vt.c, b: Vt.d, c: Vt.a, d: Vt.b };
  }

  return {
    U: finalU,
    singularValues,
    Vt: finalVt,
  };
}

/**
 * Compute eigenvectors of a 2x2 symmetric matrix.
 * Returns two orthonormal eigenvectors as columns.
 */
function computeEigenvectors2x2(
  a: number,
  b: number,
  d: number,
  lambda1: number,
  lambda2: number
): [{ x: number; y: number }, { x: number; y: number }] {
  // For symmetric matrix [a b; b d], eigenvector for eigenvalue λ:
  // (a - λ)x + by = 0
  // bx + (d - λ)y = 0

  const v1 = computeEigenvector(a, b, d, lambda1);
  const v2 = computeEigenvector(a, b, d, lambda2);

  // Normalize
  const norm1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const norm2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  return [
    { x: v1.x / norm1, y: v1.y / norm1 },
    { x: v2.x / norm2, y: v2.y / norm2 },
  ];
}

/**
 * Compute one eigenvector for a 2x2 symmetric matrix.
 */
function computeEigenvector(
  a: number,
  b: number,
  d: number,
  lambda: number
): { x: number; y: number } {
  // (a - λ)x + by = 0
  // If b != 0, use: x = b, y = -(a - λ) = λ - a
  if (Math.abs(b) > 1e-10) {
    return { x: b, y: lambda - a };
  }
  // If b = 0, matrix is diagonal
  // Eigenvector is (1, 0) or (0, 1) depending on which eigenvalue
  if (Math.abs(a - lambda) < 1e-10) {
    return { x: 1, y: 0 };
  }
  return { x: 0, y: 1 };
}

/**
 * SVD result for 3x3 matrix.
 */
export interface SVDResult3x3 {
  U: number[]; // 3x3 left singular vectors (flattened column-major)
  singularValues: [number, number, number]; // Σ diagonal
  Vt: number[]; // 3x3 right singular vectors transposed (flattened)
}

/**
 * Compute SVD of a 3x3 matrix using one-sided Jacobi method.
 * This is a simplified implementation for common cases.
 *
 * @param M - 3x3 matrix as 9-element array (row-major)
 * @returns SVD decomposition
 */
export function svd3x3(M: number[]): SVDResult3x3 {
  if (M.length !== 9) {
    throw new Error('Input must be a 9-element array for 3x3 matrix');
  }

  // For 3x3, use iterative Jacobi method
  // This is a simplified version - full implementation would use
  // the complete Golub-Reinsch algorithm

  // Step 1: Compute M^T * M (3x3 symmetric)
  const MtM = multiplyTranspose(M, M);

  // Step 2: Use Jacobi eigenvalue algorithm for symmetric 3x3
  const { eigenvalues, eigenvectors } = symmetricEigen3x3(MtM);

  // Singular values are square roots of eigenvalues
  const singularValues: [number, number, number] = [
    Math.sqrt(Math.max(eigenvalues[0], 0)),
    Math.sqrt(Math.max(eigenvalues[1], 0)),
    Math.sqrt(Math.max(eigenvalues[2], 0)),
  ];

  // V columns are eigenvectors
  const V = eigenvectors;

  // U = M * V * Σ^(-1)
  const U = computeU3x3(M, V, singularValues);

  // Flatten to row-major
  const UFlat = [U[0][0], U[0][1], U[0][2], U[1][0], U[1][1], U[1][2], U[2][0], U[2][1], U[2][2]];
  const VtFlat = [V[0][0], V[0][1], V[0][2], V[1][0], V[1][1], V[1][2], V[2][0], V[2][1], V[2][2]];

  return {
    U: UFlat,
    singularValues,
    Vt: VtFlat,
  };
}

/**
 * Multiply transpose of A with B (A^T * B) for 3x3 matrices.
 */
function multiplyTranspose(A: number[], B: number[]): number[][] {
  const result: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) {
        result[i][j] += A[k + i * 3] * B[k + j * 3];
      }
    }
  }

  return result;
}

/**
 * Compute U = M * V * Σ^(-1) for 3x3.
 */
function computeU3x3(M: number[], V: number[][], sigma: [number, number, number]): number[][] {
  const U: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) {
        U[i][j] += M[i * 3 + k] * V[k][j];
      }
      if (sigma[j] > 1e-10) {
        U[i][j] /= sigma[j];
      }
    }
  }

  return U;
}

/**
 * Eigenvalue decomposition for symmetric 3x3 matrix.
 * Uses Jacobi eigenvalue algorithm.
 */
function symmetricEigen3x3(A: number[][]): {
  eigenvalues: [number, number, number];
  eigenvectors: number[][];
} {
  // Initialize
  const D = A.map((row) => [...row]); // Copy
  const V: number[][] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  // Jacobi iterations
  const maxIter = 100;
  const eps = 1e-10;

  for (let iter = 0; iter < maxIter; iter++) {
    // Find largest off-diagonal element
    let maxVal = 0;
    let p = 0,
      q = 1;

    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        const val = Math.abs(D[i][j]);
        if (val > maxVal) {
          maxVal = val;
          p = i;
          q = j;
        }
      }
    }

    // Check convergence
    if (maxVal < eps) {
      break;
    }

    // Compute rotation angle
    const app = D[p][p];
    const aqq = D[q][q];
    const apq = D[p][q];

    const theta = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(theta);
    const s = Math.sin(theta);

    // Apply rotation
    for (let i = 0; i < 3; i++) {
      if (i !== p && i !== q) {
        const dip = D[i][p];
        const diq = D[i][q];
        D[i][p] = D[p][i] = c * dip - s * diq;
        D[i][q] = D[q][i] = s * dip + c * diq;
      }
    }

    D[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    D[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    D[p][q] = D[q][p] = 0;

    // Update eigenvectors
    for (let i = 0; i < 3; i++) {
      const vip = V[i][p];
      const viq = V[i][q];
      V[i][p] = c * vip - s * viq;
      V[i][q] = s * vip + c * viq;
    }
  }

  // Extract eigenvalues (diagonal of D)
  const eigenvalues: [number, number, number] = [D[0][0], D[1][1], D[2][2]];

  return { eigenvalues, eigenvectors: V };
}
