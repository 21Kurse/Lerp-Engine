---
aliases: ['svd.ts']
tags: [blueprint, math, advanced, linear-algebra, decomposition]
type: file
related: ['[[matrix2x2.ts]]', '[[complex.ts]]']
tests: ['[[svd.test.ts]]']
tested_by: []
---

# 📐 Singular Value Decomposition (SVD) 2x2

**Path:** `src/lib/math/svd.ts`  
**Role:** Analytical matrix decomposition for 2D spatial transformations.  
**🧠 Core Mathematical Logic:** Computes the Singular Value Decomposition $M = U \Sigma V^T$ of an arbitrary $2 \times 2$ real matrix via an exact analytical method. This algorithm mathematically factors any linear transformation into a composition of three primitive operations: an initial rotation ($V^T$), an axis-aligned scaling ($\Sigma$), and a final rotation/reflection ($U$).

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is advanced matrix factorization bridging linear algebra and spectral graph theory.

1. **Symmetric Positive Semi-Definite Matrix:**
   $$W = M^T M$$
2. **Eigenvalues of $W$ (Squared Singular Values):**
   $$\det(M^T M - \lambda I) = 0 \implies \lambda_1, \lambda_2$$
   $$\sigma_1 = \sqrt{\lambda_1}, \quad \sigma_2 = \sqrt{\lambda_2}$$
3. **Right Singular Vectors ($V$):**
   Eigenvectors of $M^T M$ corresponding to $\lambda_1, \lambda_2$.
4. **Left Singular Vectors ($U$):**
   $$U = M V \Sigma^{-1} \quad \text{(for non-zero } \sigma_i \text{)}$$

---

## Block 1: Constructing the Symmetric System

### The Logic

```typescript
export function svd2x2(M: Mat2x2): SVDResult2x2 {
  const m00 = M.a * M.a + M.c * M.c;
  const m01 = M.a * M.b + M.c * M.d;
  const m10 = m01;
  const m11 = M.b * M.b + M.d * M.d;

  const trace = m00 + m11;
  const det = m00 * m11 - m01 * m01;
  const discriminant = trace * trace - 4 * det;

  let lambda1: number, lambda2: number;
  if (discriminant >= 0) {
    const sqrtDisc = Math.sqrt(discriminant);
    lambda1 = (trace + sqrtDisc) / 2;
    lambda2 = (trace - sqrtDisc) / 2;
  } else {
    lambda1 = trace / 2;
    lambda2 = trace / 2;
  }

  const sigma1 = Math.sqrt(Math.max(lambda1, 0));
  const sigma2 = Math.sqrt(Math.max(lambda2, 0));

  const V = computeEigenvectors2x2(m00, m01, m11, lambda1, lambda2);

  const maxSigma = Math.max(sigma1, sigma2, 1);
  const invSigma1 = sigma1 > 1e-10 * maxSigma ? 1 / sigma1 : 0;
  const invSigma2 = sigma2 > 1e-10 * maxSigma ? 1 / sigma2 : 0;

  let u00 = (M.a * V[0].x + M.b * V[1].x) * invSigma1;
  let u10 = (M.c * V[0].x + M.d * V[1].x) * invSigma1;
  let u01 = (M.a * V[0].y + M.b * V[1].y) * invSigma2;
  let u11 = (M.c * V[0].y + M.d * V[1].y) * invSigma2;

  if (sigma2 <= 1e-10 * maxSigma) {
    u01 = -u10;
    u11 = u00;
  }
  if (sigma1 <= 1e-10 * maxSigma) {
    u00 = -u11;
    u10 = u01;
  }
  if (sigma1 <= 1e-10 * maxSigma && sigma2 <= 1e-10 * maxSigma) {
    u00 = 1;
    u10 = 0;
    u01 = 0;
    u11 = 1;
  }

  const U: Mat2x2 = { a: u00, b: u01, c: u10, d: u11 };
  const Vt: Mat2x2 = { a: V[0].x, b: V[0].y, c: V[1].x, d: V[1].y };

  let singularValues: [number, number];
  let finalU = U;
  let finalVt = Vt;

  if (sigma1 >= sigma2) {
    singularValues = [sigma1, sigma2];
  } else {
    singularValues = [sigma2, sigma1];
    finalU = { a: U.b, b: U.a, c: U.d, d: U.c };
    finalVt = { a: Vt.c, b: Vt.d, c: Vt.a, d: Vt.b };
  }

  return { U: finalU, singularValues, Vt: finalVt };
}
```

_Code Annotations:_ Structurally enforces symmetry by assigning `m10 = m01` immediately, overriding any potential floating-point drifts that would ordinarily break the spectral theorem.

### The Math Connection

$M^T M$ is guaranteed to be symmetric and positive semi-definite. Therefore, by the Spectral Theorem, it possesses real, non-negative eigenvalues ($\lambda \ge 0$) and orthogonal eigenvectors. This translates arbitrary non-symmetric transformations into a mathematically perfect symmetric space for structural decomposition.

### The 'Why'

**Analytical vs. Iterative methods:** While algorithms like Golub-Reinsch or Jacobi rotations are used for $N \times N$ SVD decompositions, they are iterative and performance-heavy. A purely analytical algebraic solution exists _only_ for $2 \times 2$ dimensions. The engine leverages this direct, $O(1)$ constant-time calculation to perform frame-perfect SVD extractions at runtime without iteration latency.

---

## Block 2: Computing the Orthogonal Subspaces ($V$)

### The Logic

```typescript
function computeEigenvectors2x2(
  a: number,
  b: number,
  d: number,
  lambda1: number,
  lambda2: number
): [{ x: number; y: number }, { x: number; y: number }] {
  const v1 = computeEigenvector(a, b, d, lambda1);
  const v2 = computeEigenvector(a, b, d, lambda2);

  const norm1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const norm2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  return [
    { x: v1.x / norm1, y: v1.y / norm1 },
    { x: v2.x / norm2, y: v2.y / norm2 },
  ];
}

function computeEigenvector(
  a: number,
  b: number,
  d: number,
  lambda: number
): { x: number; y: number } {
  if (Math.abs(b) > 1e-10) {
    return { x: b, y: lambda - a };
  }
  if (Math.abs(a - lambda) < 1e-10) {
    return { x: 1, y: 0 };
  }
  return { x: 0, y: 1 };
}
```

_Code Annotations:_ Analytically derives the null space of the symmetric matrix. It features early branching to handle diagonalized states (where $b = 0$).

### The Math Connection

Solves $\begin{bmatrix} a-\lambda & b \\ b & d-\lambda \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} 0 \\ 0 \end{bmatrix}$. If $b \neq 0$, the vector $\begin{bmatrix} b \\ \lambda-a \end{bmatrix}$ is strictly orthogonal to the first row by definition of the determinant equal to $0$.

### The 'Why'

**Determinism:** This method avoids dividing by the matrix entries, circumventing `Infinity` failures when matrix values approach zero. The hard-checks against $1e-10$ lock the structural response when dealing with completely diagonal matrices, preventing the generation of $0/0$ `NaN` vectors.

---

## Block 3: Computing the Left Vectors ($U$) and Complement Mapping

### The Logic

```typescript
// U = M * V * diag(1/σ1, 1/σ2)
let u00 = (M.a * V[0].x + M.b * V[1].x) * invSigma1;
let u10 = (M.c * V[0].x + M.d * V[1].x) * invSigma1;
let u01 = (M.a * V[0].y + M.b * V[1].y) * invSigma2;
let u11 = (M.c * V[0].y + M.d * V[1].y) * invSigma2;

// When a singular value is near zero, complete U with orthonormal complement
if (sigma2 <= 1e-10 * maxSigma) {
  u01 = -u10;
  u11 = u00;
}
if (sigma1 <= 1e-10 * maxSigma) {
  u00 = -u11;
  u10 = u01;
}
```

_Code Annotations:_ Mathematically enforces $U = M V \Sigma^{-1}$. Crucially, if a singular value collapses to $0$, it triggers an orthogonal complement patch (`u01 = -u10`).

### The Math Connection

If a singular value is zero ($\sigma_2 = 0$), the transformation crushes space into a 1D line or point. $M V \Sigma^{-1}$ is mathematically undefined (division by zero). By setting `u01 = -u10` and `u11 = u00`, the engine artificially constructs a valid $90^\circ$ rotation mapping against the surviving dimension, forcing $U$ to remain a structurally pure $SO(2)$ orthogonal matrix.

### The 'Why'

**Rendering Engine Survival:** Rendering pipelines and physics simulators assume coordinate bases are full-rank. If $U$ were allowed to collapse into a degenerate matrix (containing $[0,0]$ columns), any inverse-kinematics or camera mapping relying on the decomposition would instantly poison the view matrix with `NaN`. The complement patch guarantees engine survival.

---

## ⚠️ Edge Cases & Stability Concerns

- **Singular Collapses (Non-Invertible Matrices):** If $\det(M) = 0$, at least one singular value becomes exactly $0$. The orthogonal complement logic rescues the rotation matrix, but the geometric interpretation means an entire spatial dimension was irrecoverably destroyed.
- **Negative Determinants:** SVD mathematically guarantees $\sigma_1, \sigma_2 \ge 0$. If the original matrix $M$ involved a reflection (flip), that negative sign gets absorbed into the matrices $U$ or $V$.
- **Descending Order Swapping:** SVD strictly dictates that $\Sigma$ must be ordered $\sigma_1 \ge \sigma_2$. If the analytical derivation returns them reversed, the algorithm explicitly flips the singular values and structurally transposes the columns/rows of $U$ and $V^T$ to preserve mathematical convention without violating the transformation payload.
