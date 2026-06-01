---
aliases:
  - index.ts
  - types/index.ts
tags:
  - blueprint
  - types
  - type-definitions
  - core
type: file
related:
  - '[[vector2d.ts]]'
  - '[[matrix2x2.ts]]'
  - '[[vector3d.ts]]'
  - '[[matrix3x3.ts]]'
tests: []
tested_by: []
---

# 🏗️ Types Index — Core Type Definitions

**Path:** `src/types/index.ts`
**Role:** Central type definition file for the entire linear algebra visualizer. Defines vector, matrix, viewport, result, and config types, plus shared constants and naming helpers.

---

## Block 1: Vector & Matrix Type Definitions

### The Logic

Defines `Vector2D = { x: number; y: number; name?: string; color?: string }` and `Matrix2x2 = { a: number; b: number; c: number; d: number; name?: string; color?: string }` where entries map to $\begin{pmatrix} a & b \\ c & d \end{pmatrix}$. 3D extensions: `Vector3D = { x; y; z; name?; color? }` and `Matrix3x3` with 9 entries `a` through `i` in row-major order.

```typescript
export interface Vector2D {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly visible?: boolean;
}

export interface Matrix2x2 {
  readonly id: string;
  readonly name: string;
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly color: string;
}

// ...

export interface Vector3D {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly color: string;
  readonly visible?: boolean;
}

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
```

_Code Annotations:_

- All core types carry `readonly` properties and co-located identity fields (`id`, `name`, `color`) so the UI can decorate objects without separate lookup maps.
- `Matrix2x2` uses named entries `a,b,c,d` (row-major: top row a,b; bottom row c,d) instead of a nested array, avoiding row/column-major ambiguity.
- `Matrix3x3` uses zero-indexed `mRC` naming (row R, column C) for the 3x3 case where single-letter names would be unwieldy.

### The Architecture Connection

Optional `name` and `color` on every vector/matrix type allows the UI to decorate mathematical objects with identity and visual properties without separate lookup maps. This co-locates data with its presentation metadata.

### The 'Why'

**Flat 2×2 matrix (not nested array):** `{ a, b, c, d }` avoids the ambiguity of `number[][]` (row-major vs column-major) and `number[4]` (which index is which entry?). Named fields make the mapping self-documenting.

---

## Block 2: Viewport & Result Types

### The Logic

`Viewport = { centerX; centerY; zoom }` defines the 2D camera state. `ComputedResult` pairs raw numbers with formatted strings: `{ determinant: number; determinantStr: string; eigenvalues: EigenPair[]; ... }`. `EigenPair = { value: ComplexEigenPair; vector?: Vector2D }`. `NumericResult` is a discriminated union: `{ type: 'scalar' | 'vector' | 'matrix'; value: number | Vector2D | Matrix2x2 }`.

```typescript
export interface ComputedResult {
  id: string;
  label: string; // e.g. "a + b"
  vector: { x: number; y: number };
  color: string;
  operationType: OperationType;
}

export interface NumericResult {
  id: string;
  label: string; // e.g. "a · b"
  value: number;
}

// ...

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
```

_Code Annotations:_

- `ComputedResult` stores both the computed vector (`{x, y}`) and a display `label` (e.g. "a + b"), avoiding re-derivation of format strings on re-render.
- `EigenResult` separates real eigenvalue/vector pairs from complex-conjugate pairs that have no spatial eigenvector in R^2.
- `NumericResult` is a scalar result (dot product, determinant, etc.) pairing a numeric value with a human-readable label.

### The Architecture Connection

`ComputedResult` provides both the numeric value (for further computation) and a formatted string (for display). This dual representation avoids recomputing format strings when the UI re-renders without state change.

### The 'Why'

**Discriminated union for NumericResult:** The `type` field enables TypeScript narrowing: `if (result.type === 'vector')` narrows `result.value` to `Vector2D`. This prevents accidental access of the wrong shape.

---

## Block 3: Constants & Naming Helpers

### The Logic

`VECTOR_COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7']` — default palette for auto-assignment. `MATRIX_COLORS = ['#A8E6CF', '#FFD3B6', '#FF8B94', '#DCEDC1', '#FFA07A']`. `MAX_VECTORS = 10`, `MAX_MATRICES = 5`, `MAX_RESULTS = 20` — session caps. `RenderMode = '2d' | '3d'`. `nextVectorName(n)` returns `'a'`, `'b'`, …, `'z'`, `'a₁'`, `'b₁'`, …; `nextMatrixName(n)` returns `'A'`, `'B'`, …, `'Z'`, `'A₁'`, `'B₁'`, … .

```typescript
export const VECTOR_COLORS = ['#ff6b6b', '#4ecdc4', '#ffd93d', '#a78bfa', '#f97316', '#22d3ee'];
export const MATRIX_COLORS = ['#a855f7', '#0ea5e9', '#f59e0b', '#10b981'];

// ...

export function nextVectorName(index: number): string {
  const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
  const n = index + 1; // 1-based
  const sub = String(n)
    .split('')
    .map((ch) => SUBSCRIPT_DIGITS[Number(ch)])
    .join('');
  return `v${sub}`;
}

export function nextMatrixName(index: number): string {
  const charCode = 65 + (((index % 26) + 26) % 26); // 'A' = 65, cycle of 26
  return String.fromCharCode(charCode);
}
```

_Code Annotations:_

- `VECTOR_COLORS` and `MATRIX_COLORS` are fixed palettes used for round-robin color assignment when the user adds a new object without specifying a color.
- `nextVectorName` maps index 0→"v₁", 1→"v₂", etc. using Unicode subscript digits for clean typographic display.
- `nextMatrixName` cycles through uppercase ASCII A–Z (charCode 65+), wrapping via modulo 26.

### The Math Connection

Vector names follow the lowercase convention ($\vec{a}, \vec{b}, \vec{c}$) while matrix names follow the uppercase convention ($A, B, C$) — consistent with standard linear algebra notation used by Strang, Axler, and most textbooks.

### The 'Why'

**Session caps:** `MAX_VECTORS = 10` prevents both UI clutter and performance degradation. Each active vector triggers recomputation of all results; unbounded growth would make the O(n²) eigen/svd computations impractical.

---

## Key Types & Constants

| Type / Constant                           | Description                              |
| ----------------------------------------- | ---------------------------------------- |
| `Vector2D`                                | 2D vector with optional name/color       |
| `Matrix2x2`                               | 2×2 matrix with named entries a–d        |
| `Vector3D` / `Matrix3x3`                  | 3D extensions                            |
| `Viewport`                                | Camera center + zoom                     |
| `ComputedResult`                          | Paired numeric + formatted result        |
| `EigenPair` / `ComplexEigenPair`          | Eigenvalue + optional eigenvector        |
| `NumericResult`                           | Discriminated scalar/vector/matrix union |
| `RenderMode`                              | `'2d'` or `'3d'`                         |
| `VECTOR_COLORS` / `MATRIX_COLORS`         | Default 5-color palettes                 |
| `MAX_VECTORS` / `MAX_MATRICES`            | Session object caps                      |
| `nextVectorName(n)` / `nextMatrixName(n)` | Auto-naming helpers                      |

## System Dependencies

- Pure TypeScript type definitions — no runtime dependencies

## ⚠️ Edge Cases & Stability Concerns

- **Name overflow:** `nextVectorName` with $n > 26$ appends subscript digits; $n > 26 \times 100$ would produce `a₁₀₀` — visually wide but not technically broken.
- **Optional color undefined:** Components that assume `color` is defined will render `undefined` as CSS color string, resulting in black or no stroke. Always check or provide defaults.
- **Matrix3x3 flat entries:** Nine named fields `a`–`i` in row-major order; no compile-time enforcement that the user doesn't confuse row/column indexing.
