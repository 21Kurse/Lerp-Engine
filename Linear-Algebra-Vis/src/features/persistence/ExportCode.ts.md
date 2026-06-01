---
aliases:
  - ExportCode.ts
tags:
  - blueprint
  - feature
  - persistence
  - export
  - code-generation
  - python
  - numpy
  - sympy
  - glsl
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[vector2d.ts]]'
tests: []
tested_by: []
---

# 💻 Export Code — Programmatic Code Generation

**Path:** `src/features/persistence/ExportCode.ts`
**Role:** Generates executable Python (NumPy/SymPy/plain) and GLSL shader code from the current linear algebra state, enabling reproducibility and downstream computation.

---

## Block 1: Multi-Format Code Generation

### The Logic

`createExportCode()` returns an `ExportCode` instance with `Required<ExportCodeConfig>` defaults. `generate(state, format)` switches on `CodeFormat`: `'numpy' | 'sympy' | 'python' | 'glsl'`. Each format has a dedicated generator method (`toNumPy`, `toSymPy`, `toPlainPython`, `toGLSL`). `precision` (default 6) controls decimal places; `identifierPrefix` (default `v`) controls variable naming.

```typescript
private exportVectorsPython(vectors: (Vector2D | Vector3D)[]): CodeExportResult {
  const lines: string[] = [];
  const dependencies = ['numpy'];

  if (this.config.pythonFormat === 'numpy') {
    lines.push('import numpy as np');
    lines.push('');
    if (this.config.includeComments) {
      lines.push('# Vectors');
    }
    for (const vector of vectors) {
      const x = this.formatNumber(vector.x);
      const y = this.formatNumber(vector.y);
      const is3D = 'z' in vector && vector.z !== undefined;
      const comment = this.config.includeComments ? ` # ${vector.name || vector.id}` : '';
      const varName = this.getValidIdentifier(vector.name, vector.id, 'vec');
      if (is3D) {
        const z = this.formatNumber((vector as Vector3D).z);
        lines.push(`${varName} = np.array([${x}, ${y}, ${z}])${comment}`);
      } else {
        lines.push(`${varName} = np.array([${x}, ${y}])${comment}`);
      }
    }
  }
  // ... sympy and plain branches follow same pattern
  return {
    code: lines.join('\n'),
    language: 'python',
    dependencies,
    description: 'Python export of vectors',
  };
}

private exportMatricesPython(matrices: Matrix3x3[]): CodeExportResult {
  const lines: string[] = [];
  const dependencies = ['numpy'];
  // ... import and comment lines
  for (const matrix of matrices) {
    const comment = this.config.includeComments ? ` # ${matrix.name || matrix.id}` : '';
    const varName = this.getValidIdentifier(matrix.name, matrix.id, 'mat');
    const m = this.formatMatrix(matrix);
    lines.push(`${varName} = np.array([`);
    lines.push(`  [${m[0][0]}, ${m[0][1]}, ${m[0][2]}],`);
    lines.push(`  [${m[1][0]}, ${m[1][1]}, ${m[1][2]}],`);
    lines.push(`  [${m[2][0]}, ${m[2][1]}, ${m[2][2]}]`);
    lines.push(`])${comment}`);
  }
  // ... returns CodeExportResult
}
```

_Code Annotations:_

- `exportVectorsPython` branches on `pythonFormat` (numpy/sympy/plain) to select the import and constructor style (`np.array` vs `Matrix` vs plain list).
- `exportMatricesPython` uses the shared `formatMatrix` helper to produce a 2D array of rounded values, then emits row-by-row into `np.array([...])`.
- The `is3D` check via `'z' in vector` distinguishes 2D from 3D vectors at runtime.

### The Architecture Connection

Code export bridges the interactive visualization to scriptable computation. NumPy format targets numerical work, SymPy targets symbolic verification, plain Python requires no dependencies, and GLSL targets GPU shader pipelines. This multi-format strategy covers the major downstream consumers of linear algebra state.

### The 'Why'

**Identifier sanitization:** `sanitizeIdentifier(name)` replaces non-alphanumeric characters with underscores and prepends the prefix if the name starts with a digit. This prevents invalid Python/GLSL identifiers like `2vec` → `v_2vec`.

---

## Block 2: Format-Specific Generation

### The Logic

- **NumPy:** `np.array([...])` for matrices and vectors; `np.linalg.*` for eigendecomposition; imports `numpy as np`
- **SymPy:** `Matrix([...])` for exact symbolic matrices; `M.eigenvals()` / `M.eigenvects()` for symbolic eigenanalysis; imports from `sympy`
- **Plain Python:** Flat lists for matrices `[a,b,c,d]`, nested for 3×3; manual determinant/eigenvalue formulas
- **GLSL:** `mat2(a,b,c,d)` / `mat3(...)` with column-major ordering; `uniform` declarations for shader integration

```typescript
private exportVectorsGLSL(vectors: (Vector2D | Vector3D)[]): CodeExportResult {
  const lines: string[] = [];
  const dependencies: string[] = [];
  const precision = this.config.glslPrecision;

  if (this.config.includeComments) {
    lines.push('// Vectors');
  }
  for (const vector of vectors) {
    const x = this.formatNumber(vector.x);
    const y = this.formatNumber(vector.y);
    const is3D = 'z' in vector && vector.z !== undefined;
    const comment = this.config.includeComments ? ` // ${vector.id}` : '';
    if (is3D) {
      const z = this.formatNumber((vector as Vector3D).z);
      lines.push(`${precision} vec3 ${vector.id} = vec3(${x}, ${y}, ${z});${comment}`);
    } else {
      lines.push(`${precision} vec2 ${vector.id} = vec2(${x}, ${y});${comment}`);
    }
  }
  return { code: lines.join('\n'), language: 'glsl', dependencies,
           description: 'GLSL vector declarations' };
}

private exportMatricesGLSL(matrices: Matrix3x3[]): CodeExportResult {
  const lines: string[] = [];
  const precision = this.config.glslPrecision;

  for (const matrix of matrices) {
    const comment = this.config.includeComments ? ` // ${matrix.id}` : '';
    const m = this.formatMatrix(matrix);
    lines.push(`${precision} mat3 ${matrix.id} = mat3(`);
    lines.push(`  vec3(${m[0][0]}, ${m[1][0]}, ${m[2][0]}),`);
    lines.push(`  vec3(${m[0][1]}, ${m[1][1]}, ${m[2][1]}),`);
    lines.push(`  vec3(${m[0][2]}, ${m[1][2]}, ${m[2][2]})`);
    lines.push(`);${comment}`);
  }
  return { code: lines.join('\n'), language: 'glsl', dependencies: [],
           description: 'GLSL mat3 declarations' };
}
```

_Code Annotations:_

- GLSL vectors use the configured `glslPrecision` qualifier (`lowp`/`mediump`/`highp`) before each declaration.
- `exportMatricesGLSL` transposes row-major `formatMatrix` output into column-major GLSL `mat3(col0, col1, col2)` — note the index swap `[row][col]` → `vec3([0][col], [1][col], [2][col])`.
- GLSL uses `vector.id` directly as the variable name (no sanitization beyond what the user provides).

### The Math Connection

NumPy uses row-major C-order by default (`np.array([[a,b],[c,d]])`), while GLSL uses column-major (`mat2(col0, col1)` — column vectors packed sequentially). The generator transposes when switching between conventions, preserving the mathematical semantics across formats.

### The 'Why'

**Column-major GLSL:** GLSL `mat2(a, b, c, d)` fills column-by-column: column 0 = `(a, b)`, column 1 = `(c, d)`. The generator maps `Mat2x2[[a,b],[c,d]]` → `mat2(a, c, b, d)` to maintain the same linear transformation in shader space.

---

## Block 3: Precision & Rounding

### The Logic

`formatNumber(value, precision)` rounds to `precision` decimal places and strips trailing zeros. Special values: `NaN → 'nan'`, `Infinity → 'inf'`, `-Infinity → '-inf'`. `formatComplex(re, im, precision)` produces `re + im*j` or `re - |im|*j` notation.

```typescript
private formatNumber(num: number): string {
  const rounded =
    Math.round(num * Math.pow(10, this.config.precision)) / Math.pow(10, this.config.precision);
  return rounded.toString();
}

private formatMatrix(m: Matrix3x3): number[][] {
  return [
    [this.round(m.m00), this.round(m.m01), this.round(m.m02)],
    [this.round(m.m10), this.round(m.m11), this.round(m.m12)],
    [this.round(m.m20), this.round(m.m21), this.round(m.m22)],
  ];
}

private getValidIdentifier(name: string | undefined, id: string, prefix: string): string {
  if (name) {
    // Replace non-alphanumeric characters with underscores
    let sanitized = name.replace(/[^a-zA-Z0-9_]/g, '_');
    // Ensure it doesn't start with a number
    if (/^[0-9]/.test(sanitized)) {
      sanitized = `${prefix}_${sanitized}`;
    }
    return sanitized;
  }
  // Fallback if name is not provided
  return `${prefix}_${id.replace(/[^a-zA-Z0-9_]/g, '_')}`;
}
```

_Code Annotations:_

- `formatNumber` uses `Math.pow(10, precision)` scaling to round, then `toString()` — trailing zeros are naturally stripped by JS number-to-string conversion.
- `formatMatrix` returns a 3x3 nested array of pre-rounded numbers, consumed by both Python and GLSL exporters.
- `getValidIdentifier` applies the regex `/[^a-zA-Z0-9_]/g` to strip special chars, then prepends `prefix_` if the result would start with a digit (invalid in Python/GLSL).

### The 'Why'

**Trailing zero stripping:** `1.000000` → `1.0` keeps generated code readable without losing the `.0` that distinguishes floats from ints in Python.

---

## Key Functions & Methods

| Method                    | Description                           |
| ------------------------- | ------------------------------------- |
| `generate(state, format)` | Generate code string for given format |
| `toNumPy(state)`          | NumPy-flavored Python export          |
| `toSymPy(state)`          | SymPy symbolic Python export          |
| `toPlainPython(state)`    | Dependency-free Python export         |
| `toGLSL(state)`           | GLSL shader code export               |
| `setConfig(partial)`      | Update configuration                  |
| `getConfig()`             | Read current configuration            |

## System Dependencies

- `Vec2`, `Mat2x2` types from `../../lib/math/types`
- `ComputedResult` for eigen/svd data

## ⚠️ Edge Cases & Stability Concerns

- **Very large/small numbers:** `precision=6` may lose significance for values outside $[10^{-6}, 10^{6}]$; consider scientific notation for extreme magnitudes.
- **GLSL column-major transpose:** Incorrect transpose silently produces a transposed transformation — visually wrong but not a crash.
- **Identifier collisions:** Two vectors both named "v" after sanitization produce duplicate variable names in generated code; no deduplication logic exists.
