---
aliases:
  - matrix2x2.ts
tags:
  - blueprint
  - math
  - core
  - linear-algebra
  - matrix
  - 2d
  - Done
type: file
related:
  - '[[vector2d.ts]]'
  - '[[matrix3x3.ts]]'
tests: []
tested_by: []
---

# 📐 Matrix 2x2 Core Engine

**Path:** `src/lib/math/matrix2x2.ts`  
**Role:** Primary 2D linear transformation engine.  
**🧠 Core Mathematical Logic:** Handles deterministic linear mapping via $2 \times 2$ real matrices, establishing the foundation for coordinate mapping, determinant scaling, basis vector extraction, and spectral theorem algorithms (eigen-decomposition for both real and complex invariant subspaces).

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is fundamental linear algebra and eigenvalue derivation via the characteristic polynomial.

1. **Determinant (Area Scaling):**
   $$\det(A) = \det\begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc$$
2. **Linear Transformation:**
   $$A\vec{x} = \begin{bmatrix} a & b \\ c & d \end{bmatrix}\begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} ax+by \\ cx+dy \end{bmatrix}$$
3. **Characteristic Equation for Eigenvalues:**
   $$\lambda^2 - \text{tr}(A)\lambda + \det(A) = 0$$
   where the trace $\text{tr}(A) = a+d$. Roots are found via the quadratic formula:
   $$\lambda = \frac{\text{tr}(A) \pm \sqrt{\text{tr}(A)^2 - 4\det(A)}}{2}$$

---

## Block 1: Determinant & Basis Extraction

### The Logic

```typescript
export function determinant(m: Mat): number {
  return m.a * m.d - m.b * m.c;
}

export function basisVectors(m: Mat): { î: Pt; ĵ: Pt } {
  return {
    î: { x: m.a, y: m.c },
    ĵ: { x: m.b, y: m.d },
  };
}
```

_Code Annotations:_ The functions rely exclusively on strongly typed primitive scalar properties (`m.a`, `m.b`, etc.) without looping over multidimensional arrays (`m[0][1]`).

### The Math Connection

This extracts the standard basis mappings $\hat{i} \to \begin{bmatrix} a \\ c \end{bmatrix}$ and $\hat{j} \to \begin{bmatrix} b \\ d \end{bmatrix}$ directly from the column space of the matrix, establishing the geometric area scalar ($\det(A)$).

### The 'Why'

**Cache coherence and V8 object optimization:** Array structures like `[[a,b],[c,d]]` require pointer chasing through JS arrays. A flat `{ a, b, c, d }` object aligns tightly in memory, eliminating cache misses during deep transformation hierarchies and guaranteeing fast 2D rendering pipeline ingestion.

---

## Block 2: Transformation Pipeline

### The Logic

```typescript
export function transformPoint(m: Mat, p: Pt): Pt {
  return {
    x: m.a * p.x + m.b * p.y,
    y: m.c * p.x + m.d * p.y,
  };
}

export function identityMatrix(): Mat {
  return { a: 1, b: 0, c: 0, d: 1 };
}
```

_Code Annotations:_ Direct FMA (Fused Multiply-Add) calculation for $X$ and $Y$ coordinates individually.

### The Math Connection

Executes the matrix-vector dot product row-by-column.

### The 'Why'

**Execution Speed:** This is the hottest path in any rendering engine. By avoiding intermediate object creation or `reduce()` calls, the compiler inlines this mathematical function, achieving near-native WebAssembly parity execution for thousands of vertex updates per frame.

---

## Block 3: Eigen-Decomposition

### The Logic

```typescript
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
      if (Math.abs(m.b) > eps) return normalize({ x: m.b, y: lambda - m.a });
      if (Math.abs(m.c) > eps) return normalize({ x: lambda - m.d, y: m.c });

      // Diagonal matrix cases
      if (Math.abs(lambda1 - lambda2) < eps) return { x: 1, y: 0 };
      if (Math.abs(m.a - lambda) < eps) return { x: 1, y: 0 };
      return { x: 0, y: 1 };
    }

    const pairs: EigenPair[] = [];
    pairs.push({ value: lambda1, vector: eigenvectorFor(lambda1) });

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
```

_Code Annotations:_

- `const eps` calculates a relative epsilon dynamically based on the matrix scale, rather than an absolute `1e-10`.
- The code actively branches to handle real vs. complex conjugate eigenvalues based on the algebraic `discriminant`.

### The Math Connection

This algebraically solves $\det(A - \lambda I) = 0$. For real roots, it calculates the null space of $(A - \lambda I)$ to find the associated eigenvector $\vec{v}$. For complex roots, it cleanly separates the real and imaginary components of $\lambda = \alpha \pm \beta i$.

### The 'Why'

**Numerical robustness over textbook purity:** Textbook algorithms fail on floating-point precision bounds. Using a dynamically scaled `eps` threshold ensures that eigenvalues very close to each other (e.g., repeated roots of the identity matrix) are treated cleanly without attempting to divide by machine-zero.

---

## Block 4: Matrix Inverse

### The Logic

```typescript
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
```

_Code Annotations:_ Checks if the determinant is practically zero to prevent division by zero. It then swaps `a` and `d`, negates `b` and `c`, and divides by the determinant.

### The Math Connection

This is the standard formula for a $2 \times 2$ inverse: $A^{-1} = \frac{1}{ad-bc}\begin{bmatrix}d & -b \\ -c & a\end{bmatrix}$. If $\det(A) = 0$, the matrix squishes space into a lower dimension, destroying information, and therefore cannot be inverted.

### The 'Why'

**Safeguarding transformations:** A hard check against `1e-10` is used because floating-point precision can result in a determinant of `1e-16` instead of `0`. Failing to catch this would result in massive, coordinate-breaking values when dividing by `det`.

---

## ⚠️ Edge Cases & Stability Concerns

- **Repeated Eigenvalues (Degenerate Matrices):** If $\lambda_1 \approx \lambda_2$ (distance $< \epsilon$), the engine safely defaults to a standard basis $\{ \hat{i}, \hat{j} \}$ rather than blowing up when attempting to solve an infinitely spanning null space.
- **Float Underflow/Overflow:** If matrix values are massively scaled ($10^{15}$) or infinitesimally small, `trace * trace` can trigger `Infinity` or underflow. The `eps` scalar handles minor relative drifts, but not extreme structural scaling.
- **Shear Matrices Null Space:** Extreme shears (e.g., $b \gg 10^{10}$) can skew eigenvectors into numerical overlap with the basis, registering mathematically distinct but computationally parallel vectors.
