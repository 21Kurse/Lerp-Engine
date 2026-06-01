---
aliases:
  - matrix3x3.ts
tags:
  - blueprint
  - math
  - core
  - linear-algebra
  - matrix
  - 3d
  - Done
type: file
related:
  - '[[vector3d.ts]]'
  - '[[matrix2x2.ts]]'
tests: []
tested_by: []
---

# 📐 Matrix 3x3 Core Engine

**Path:** `src/lib/math/matrix3x3.ts`  
**Role:** Primary 3D linear transformation engine.  
**🧠 Core Mathematical Logic:** Handles deterministic 3D mapping via $3 \times 3$ matrices, determinant geometric volume computation, composite tensor multiplication, and a rigorous, algebraically pure characteristic polynomial solver for eigen-decomposition in $\mathbb{R}^3$.

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is advanced linear algebra coupled with Galois theory polynomial root finding.

1. **Determinant (Volume Scaling):**
   $$\det(A) = a(ei-fh) - b(di-fg) + c(dh-eg)$$
2. **Matrix Multiplication:**
   $$[C]_{ij} = \sum_{k=1}^3 A_{ik} B_{kj}$$
3. **Characteristic Polynomial (Cubic):**
   $$\det(A - \lambda I) = -\lambda^3 + \text{tr}(A)\lambda^2 - C\lambda + \det(A) = 0$$
   where $C$ is the sum of principal minors:
   $$C = (A_{11}A_{22} - A_{12}A_{21}) + (A_{11}A_{33} - A_{13}A_{31}) + (A_{22}A_{33} - A_{23}A_{32})$$

---

## Block 1: The Matrix Product

### The Logic

```typescript
export function multiply(a: Matrix3x3, b: Matrix3x3): Matrix3x3 {
  return {
    id: '__composite__',
    // ... hard-coded row-by-column combinations
    m00: a.m00 * b.m00 + a.m01 * b.m10 + a.m02 * b.m20,
    // ... (9 rows total)
  };
}
```

_Code Annotations:_ The system entirely avoids generic looping constructs. All 27 multiplications and 18 additions are hardcoded into an object literal payload.

### The Math Connection

Executes standard matrix multiplication representing the composition of two geometric transformations: $T(\vec{x}) = (A \cdot B)\vec{x}$.

### The 'Why'

**Unrolling loops for register optimization:** $3 \times 3$ loops (`for i, for j, for k`) are notoriously difficult for JavaScript JIT compilers to optimize due to bounds checking overhead. By fully unrolling the loop algebraically, the code maps directly to sequential ALU/SIMD instructions, eliminating branch prediction failures during heavy 60FPS transformation nesting.

---

## Block 2: The Depressed Cubic Solver

### The Logic

```typescript
function solveCubic(a: number, b: number, c: number, d: number): number[] {
  // Depressed cubic substitution: x = t - b/(3a)
  const p = (3 * a * c - b * b) / (3 * a * a);
  const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
  const disc = (q * q) / 4 + (p * p * p) / 27;
  // ... Handles 1 real root, 3 real roots (trig), and multiple roots
}
```

_Code Annotations:_ Translates the general cubic $ax^3+bx^2+cx+d = 0$ into a depressed cubic $t^3 + pt + q = 0$. Evaluates the analytical discriminant `disc`.

### The Math Connection

This is Cardano's formula combined with François Viète's trigonometric method. It completely eschews numerical approximation (like Newton-Raphson) in favor of deterministic algebraic roots.

- $\Delta > 0$: One real root.
- $\Delta < 0$: Three distinct real roots, solved via `Math.acos()` mapped over a circle.
- $\Delta = 0$: Repeated real roots.

### The 'Why'

**Guaranteed Convergence:** Iterative numerical solvers (Newton's method) can fail to converge or oscillate infinitely on certain pathological matrices. The analytical cubic solver guarantees that exactly 3 roots (real/complex) will be found in $O(1)$ constant time, critical for maintaining frame pacing.

---

## Block 3: Null-Space Extraction (Eigenvectors)

### The Logic

```typescript
// Inside eigenDecomposition
export function eigenDecomposition(m: Matrix3x3): EigenResult3D {
  const result: EigenResult3D = { real: [], complex: [] };

  const tr = m.m00 + m.m11 + m.m22;
  const C =
    m.m00 * m.m11 -
    m.m01 * m.m10 +
    (m.m00 * m.m22 - m.m02 * m.m20) +
    (m.m11 * m.m22 - m.m12 * m.m21);
  const det = determinant(m);

  const eigenvalues = solveCubic(1, -tr, C, -det);

  if (eigenvalues.length === 3) {
    for (const lambda of eigenvalues) {
      const mat: number[][] = [
        [m.m00 - lambda, m.m01, m.m02],
        [m.m10, m.m11 - lambda, m.m12],
        [m.m20, m.m21, m.m22 - lambda],
      ];

      let v: Vec3 | null = null;
      const rows = mat.map((r) => ({ x: r[0], y: r[1], z: r[2] }));
      for (let i = 0; i < 3 && !v; i++) {
        for (let j = i + 1; j < 3 && !v; j++) {
          const cx = rows[i].y * rows[j].z - rows[i].z * rows[j].y;
          const cy = rows[i].z * rows[j].x - rows[i].x * rows[j].z;
          const cz = rows[i].x * rows[j].y - rows[i].y * rows[j].x;
          const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
          if (len > 1e-10) {
            v = { x: cx / len, y: cy / len, z: cz / len };
          }
        }
      }

      if (!v) v = { x: 1, y: 0, z: 0 };
      result.real.push({ value: lambda, vector: v });
    }
  } else if (eigenvalues.length === 1) {
    const lambda = eigenvalues[0];
    const mat: number[][] = [
      [m.m00 - lambda, m.m01, m.m02],
      [m.m10, m.m11 - lambda, m.m12],
      [m.m20, m.m21, m.m22 - lambda],
    ];

    let v: Vec3 = { x: 1, y: 0, z: 0 };
    const rows = mat.map((r) => ({ x: r[0], y: r[1], z: r[2] }));
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        const cx = rows[i].y * rows[j].z - rows[i].z * rows[j].y;
        const cy = rows[i].z * rows[j].x - rows[i].x * rows[j].z;
        const cz = rows[i].x * rows[j].y - rows[i].y * rows[j].x;
        const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
        if (len > 1e-10) {
          v = { x: cx / len, y: cy / len, z: cz / len };
          break;
        }
      }
    }

    result.real.push({ value: lambda, vector: v });

    const B = lambda - tr;
    const CL = C + lambda * (lambda - tr);
    const quadDisc = B * B - 4 * CL;

    if (quadDisc < 0) {
      result.complex.push({
        valueReal: -B / 2,
        valueImag: Math.sqrt(-quadDisc) / 2,
      });
    }
  }

  result.real.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return result;
}
```

_Code Annotations:_ Solves the homogeneous equation $(A - \lambda I)\vec{v} = 0$ by interpreting the rows of the matrix as 3D normal vectors, and calculating their geometric cross product.

### The Math Connection

The rows of $(A - \lambda I)$ define planes intersecting at the origin. Because $\det(A - \lambda I) = 0$, these planes are linearly dependent and intersect along a single line (the eigenvector). The cross-product of any two non-parallel normal vectors (rows) mathematically produces a vector pointing perfectly along this intersection line.

### The 'Why'

**Algorithmic elegance over Gaussian elimination:** Using Gaussian elimination to find the null space requires pivoting and back-substitution. The cross-product method is algebraically direct, computationally cheaper, and inherently avoids the catastrophic cancellation that plagues standard matrix solvers when operating on mathematically singular systems.

---

## Block 4: Core Geometry Operations

### The Logic

```typescript
export function determinant(m: Matrix3x3): number {
  return (
    m.m00 * (m.m11 * m.m22 - m.m12 * m.m21) -
    m.m01 * (m.m10 * m.m22 - m.m12 * m.m20) +
    m.m02 * (m.m10 * m.m21 - m.m11 * m.m20)
  );
}

export function identityMatrix(): Matrix3x3 {
  return {
    id: '__identity__',
    name: 'I',
    m00: 1,
    m01: 0,
    m02: 0,
    m10: 0,
    m11: 1,
    m12: 0,
    m20: 0,
    m21: 0,
    m22: 1,
    color: '#888',
  };
}

export function transformPoint(m: Matrix3x3, p: Vec3): Vec3 {
  return {
    x: m.m00 * p.x + m.m01 * p.y + m.m02 * p.z,
    y: m.m10 * p.x + m.m11 * p.y + m.m12 * p.z,
    z: m.m20 * p.x + m.m21 * p.y + m.m22 * p.z,
  };
}

export function basisVectors(m: Matrix3x3): { î: Vec3; ĵ: Vec3; k̂: Vec3 } {
  return {
    î: { x: m.m00, y: m.m10, z: m.m20 },
    ĵ: { x: m.m01, y: m.m11, z: m.m21 },
    k̂: { x: m.m02, y: m.m12, z: m.m22 },
  };
}
```

---

## ⚠️ Edge Cases & Stability Concerns

- **Repeated Eigenvalues ($A = \lambda I$):** If the matrix is a pure scalar matrix (e.g., identity), the cross products of all rows will equal strictly $0$. The algorithm cleanly falls back to assigning a default $\hat{i}$ basis vector `v = { x: 1, y: 0, z: 0 }`, representing that any vector is an eigenvector in this degenerate space.
- **Floating Point Cancellation in $C$:** The calculation of the principal minors $C$ involves subtracting similarly-sized large floats. This can cause precision loss affecting the cubic solver.
- **Non-Diagonalizable Matrices (Shears):** A 3D shear matrix may only yield 1 or 2 distinct eigenvectors despite having 3 real eigenvalues (algebraic multiplicity $\neq$ geometric multiplicity). The system currently calculates coordinates linearly but may technically map repeated vectors without throwing an error.
