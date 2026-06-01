---
aliases: ['least-squares.ts']
tags: [blueprint, math, applied, linear-algebra, regression]
type: file
related: ['[[matrix2x2.ts]]', '[[vector2d.ts]]']
tests: ['[[least-squares.test.ts]]']
tested_by: []
---

# 📐 Least Squares Solver

**Path:** `src/lib/math/least-squares.ts`  
**Role:** Data fitting and regression analysis engine.  
**🧠 Core Mathematical Logic:** Solves overdetermined linear systems $A\vec{x} = \vec{b}$ by projecting the vector $\vec{b}$ into the column space of $A$. This utilizes the method of Normal Equations and Gaussian Elimination with partial pivoting to minimize the $L^2$ residual norm $\|\vec{b} - A\vec{x}\|^2$.

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is applied numerical analysis and statistical geometry.

1. **The Normal Equations:**
   $$A^T A \vec{x} = A^T \vec{b}$$
2. **Coefficient of Determination ($R^2$):**
   $$R^2 = 1 - \frac{SS_{\text{res}}}{SS_{\text{tot}}} = 1 - \frac{\sum (y_i - f_i)^2}{\sum (y_i - \bar{y})^2}$$
3. **Polynomial Design Matrix:**
   $$A = \begin{bmatrix} 1 & x_1 & x_1^2 & \dots & x_1^d \\ 1 & x_2 & x_2^2 & \dots & x_2^d \\ \vdots & \vdots & \vdots & \ddots & \vdots \end{bmatrix}$$

---

## Block 1: Normal Equations Formulation

### The Logic

```typescript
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
```

_Code Annotations:_ The transpose multiplications $A^T A$ and $A^T b$ are computed implicitly through index mapping (`A[k][i] * A[k][j]`) rather than explicitly generating an $A^T$ matrix array in memory.

### The Math Connection

If $A$ is an $m \times n$ matrix (where $m > n$), $Ax = b$ generally has no exact solution. We multiply both sides by $A^T$ to collapse the system into a symmetric, square $n \times n$ invertible space, effectively finding the orthogonal projection of $b$ onto the column space of $A$.

### The 'Why'

**Memory overhead reduction:** By traversing indices explicitly rather than allocating `transpose(A)`, the engine avoids an $O(m \times n)$ heap allocation entirely, which is critical when analyzing regressions over thousands of data points at 60Hz.

---

## Block 2: Gaussian Elimination with Partial Pivoting

### The Logic

```typescript
function gaussianSolve(A: number[][], b: number[]): number[] {
  const n = A.length;
  const aug = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > maxVal) {
        maxVal = Math.abs(aug[row][col]);
        maxRow = row;
      }
    }

    if (maxRow !== col) {
      const temp = aug[col];
      aug[col] = aug[maxRow];
      aug[maxRow] = temp;
    }

    if (Math.abs(aug[col][col]) < 1e-10) {
      throw new Error('Matrix is singular or nearly singular');
    }

    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / aug[col][col];
      for (let j = col; j <= n; j++) {
        aug[row][j] -= factor * aug[col][j];
      }
    }
  }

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
```

_Code Annotations:_ "Partial Pivoting" is enforced by scanning down the column to find the absolute maximum value (`maxVal`), and explicitly swapping row arrays (`aug[col] = aug[maxRow]`) before elimination.

### The Math Connection

Gaussian elimination transforms $A$ into an upper triangular matrix $U$. The partial pivoting step acts as a permutation matrix $P$ ($PA=LU$), mathematically guaranteeing that we never divide by zero and that rounding errors are structurally minimized.

### The 'Why'

**Preventing numerical catastrophic failure:** In floating-point arithmetic, dividing by a very small number (even if not strictly zero) blows up numerical rounding errors massively. Swapping the largest possible absolute value into the pivot row completely dampens this error amplification, a necessity when analyzing highly-correlated polynomial bases.

---

## Block 3: R² and Residual Computation

### The Logic

```typescript
export function computeR2(actual: number[], predicted: number[]): number {
  const n = actual.length;
  if (n === 0) return 1;

  const mean = actual.reduce((sum, val) => sum + val, 0) / n;

  let ssTot = 0;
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
```

_Code Annotations:_ Strict algorithmic tracking of error variance versus total variance. Includes a hard boundary check for $SS_{\text{tot}} == 0$.

### The Math Connection

$R^2$ represents the proportion of the variance in the dependent variable that is predictable from the independent variable.

### The 'Why'

**Model Validation:** Rendering visual best-fits isn't enough; the system needs to feedback statistical confidence to the UI. The $SS_{\text{tot}} === 0$ condition gracefully handles perfectly horizontal, identical dataset clusters without throwing division-by-zero errors.

---

## Block 4: Model Fitting & Residuals

### The Logic

```typescript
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

export function fitLine(points: [number, number][]): LinearFitResult {
  const n = points.length;
  if (n < 2) throw new Error('Need at least 2 points for linear fit');

  const A: number[][] = [];
  const b: number[] = [];
  for (const [x, y] of points) {
    A.push([x, 1]);
    b.push(y);
  }

  const [slope, intercept] = solveLeastSquares(A, b);

  const predicted: number[] = [];
  for (const [x] of points) {
    predicted.push(slope * x + intercept);
  }

  const residuals = computeResiduals(A, b, [slope, intercept]);
  const yValues = points.map((p) => p[1]);
  const r2 = computeR2(yValues, predicted);

  return { slope, intercept, r2, residuals };
}

export function fitPolynomial(points: [number, number][], degree: number): number[] {
  const n = points.length;
  if (n <= degree)
    throw new Error(`Need more than ${degree} points for degree ${degree} polynomial`);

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

  return solveLeastSquares(A, b);
}
```

---

## ⚠️ Edge Cases & Stability Concerns

- **Normal Equation Conditioning:** The condition number of $A^T A$ is the square of the condition number of $A$ ($\kappa(A^T A) = \kappa(A)^2$). For high-degree polynomials (e.g., $d \ge 5$), the matrix becomes exponentially ill-conditioned (a Vandermonde matrix), leading Gaussian elimination to fail spectacularly.
- **Singular System Rejection:** The algorithm enforces a strict check: `if (Math.abs(aug[col][col]) < 1e-10) throw new Error(...)`. If data points share the exact same $X$ coordinates, the design matrix drops rank, making the least-squares regression mathematically undefined (an infinite number of vertical lines).
- **Extrapolation Blowup:** Fits generated here are highly volatile outside the domain of the initial point cloud, particularly for polynomials.
