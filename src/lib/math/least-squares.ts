/**
 * Least squares solver using normal equations.
 *
 * Solves Ax = b in the least squares sense by solving:
 * A^T * A * x = A^T * b
 *
 * This is the standard normal equations approach.
 */

/**
 * Result of linear least squares fit (y = mx + b).
 */
export interface LinearFitResult {
  slope: number;
  intercept: number;
  r2: number; // Coefficient of determination
  residuals: number[]; // Error at each point
}

/**
 * Solve least squares problem using normal equations.
 * Given A (m x n) and b (m x 1), find x that minimizes ||Ax - b||.
 *
 * Normal equations: A^T * A * x = A^T * b
 *
 * @param A - m x n matrix (as array of rows)
 * @param b - m x 1 vector
 * @returns Solution vector x
 */
export function solveLeastSquares(A: number[][], b: number[]): number[] {
  const m = A.length;
  const n = A[0].length;

  // Compute A^T * A (n x n)
  const AtA: number[][] = [];
  for (let i = 0; i < n; i++) {
    AtA[i] = [];
    for (let j = 0; j < n; j++) {
      AtA[i][j] = 0;
      for (let k = 0; k < m; k++) {
        AtA[i][j] += A[k][i] * A[k][j];
      }
    }
  }

  // Compute A^T * b (n x 1)
  const Atb: number[] = [];
  for (let i = 0; i < n; i++) {
    Atb[i] = 0;
    for (let k = 0; k < m; k++) {
      Atb[i] += A[k][i] * b[k];
    }
  }

  // Solve AtA * x = Atb using Gaussian elimination with partial pivoting
  return gaussianSolve(AtA, Atb);
}

/**
 * Solve linear system Ax = b using Gaussian elimination with partial pivoting.
 */
function gaussianSolve(A: number[][], b: number[]): number[] {
  const n = A.length;

  // Create augmented matrix [A|b]
  const aug = A.map((row, i) => [...row, b[i]]);

  // Forward elimination with partial pivoting
  for (let col = 0; col < n; col++) {
    // Find pivot
    let maxRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > maxVal) {
        maxVal = Math.abs(aug[row][col]);
        maxRow = row;
      }
    }

    // Swap rows
    if (maxRow !== col) {
      const temp = aug[col];
      aug[col] = aug[maxRow];
      aug[maxRow] = temp;
    }

    // Check for singular matrix
    if (Math.abs(aug[col][col]) < 1e-10) {
      // Matrix is singular or nearly singular
      throw new Error('Matrix is singular or nearly singular');
    }

    // Eliminate column
    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / aug[col][col];
      for (let j = col; j <= n; j++) {
        aug[row][j] -= factor * aug[col][j];
      }
    }
  }

  // Back substitution
  const x: number[] = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = aug[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= aug[i][j] * x[j];
    }
    x[i] /= aug[i][i];
  }

  return x;
}

/**
 * Compute residuals (b - Ax) for least squares solution.
 * @param A - Matrix
 * @param b - Target vector
 * @param x - Solution vector
 * @returns Residual vector
 */
export function computeResiduals(A: number[][], b: number[], x: number[]): number[] {
  const m = A.length;
  const n = x.length;
  const residuals: number[] = [];

  for (let i = 0; i < m; i++) {
    let predicted = 0;
    for (let j = 0; j < n; j++) {
      predicted += A[i][j] * x[j];
    }
    residuals.push(b[i] - predicted);
  }

  return residuals;
}

/**
 * Compute R² (coefficient of determination).
 * R² = 1 - SS_res / SS_tot
 * @param actual - Actual values
 * @param predicted - Predicted values
 * @returns R² value (0 to 1, where 1 is perfect fit)
 */
export function computeR2(actual: number[], predicted: number[]): number {
  const n = actual.length;
  if (n === 0) return 1;

  // Mean of actual values
  const mean = actual.reduce((sum, val) => sum + val, 0) / n;

  // Total sum of squares
  let ssTot = 0;
  // Residual sum of squares
  let ssRes = 0;

  for (let i = 0; i < n; i++) {
    ssTot += (actual[i] - mean) ** 2;
    ssRes += (actual[i] - predicted[i]) ** 2;
  }

  if (ssTot === 0) {
    return ssRes === 0 ? 1 : 0;
  }

  return 1 - ssRes / ssTot;
}

/**
 * Fit a line (y = mx + b) to data points using least squares.
 * @param points - Array of [x, y] pairs
 * @returns Linear fit result with slope, intercept, R², and residuals
 */
export function fitLine(points: [number, number][]): LinearFitResult {
  const n = points.length;
  if (n < 2) {
    throw new Error('Need at least 2 points for linear fit');
  }

  // Build design matrix A for y = mx + b
  // A = [[x1, 1], [x2, 1], ...]
  const A: number[][] = [];
  const b: number[] = [];

  for (const [x, y] of points) {
    A.push([x, 1]);
    b.push(y);
  }

  // Solve for [m, b]
  const [slope, intercept] = solveLeastSquares(A, b);

  // Compute predicted values
  const predicted: number[] = [];
  for (const [x] of points) {
    predicted.push(slope * x + intercept);
  }

  // Compute residuals
  const residuals = computeResiduals(A, b, [slope, intercept]);

  // Compute R²
  const yValues = points.map((p) => p[1]);
  const r2 = computeR2(yValues, predicted);

  return {
    slope,
    intercept,
    r2,
    residuals,
  };
}

/**
 * Fit a polynomial of degree d to data points.
 * @param points - Array of [x, y] pairs
 * @param degree - Polynomial degree
 * @returns Polynomial coefficients (highest degree first)
 */
export function fitPolynomial(points: [number, number][], degree: number): number[] {
  const n = points.length;
  if (n <= degree) {
    throw new Error(`Need more than ${degree} points for degree ${degree} polynomial`);
  }

  // Build design matrix for polynomial fit
  // A[i][j] = x_i^j for j = 0, 1, ..., degree
  const A: number[][] = [];
  const b: number[] = [];

  for (const [x, y] of points) {
    const row: number[] = [];
    for (let j = 0; j <= degree; j++) {
      row.push(Math.pow(x, j));
    }
    A.push(row);
    b.push(y);
  }

  // Solve for coefficients
  return solveLeastSquares(A, b);
}
