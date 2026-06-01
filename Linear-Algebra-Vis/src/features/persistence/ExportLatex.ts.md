---
aliases:
  - ExportLatex.ts
tags:
  - blueprint
  - feature
  - persistence
  - export
  - latex
  - typesetting
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[vector2d.ts]]'
tests: []
tested_by: []
---

# 📝 Export LaTeX — Mathematical Typesetting

**Path:** `src/features/persistence/ExportLatex.ts`
**Role:** Generates LaTeX code for matrices, vectors, and computation results using `pmatrix`/`bmatrix` environments with optional math-environment wrapping and pi-fraction detection.

---

## Block 1: Matrix & Vector LaTeX Generation

### The Logic

`createExportLatex()` returns an `ExportLatex` instance. `generate(state)` produces LaTeX strings for each entity in state. 2×2 matrices use `\begin{pmatrix} a & b \\ c & d \end{pmatrix}` by default (configurable to `bmatrix` via `matrixStyle`). Vectors use column format `\begin{pmatrix} x \\ y \end{pmatrix}`. 3×3 matrices extend the pattern naturally.

```typescript
exportVectors(vectors: (Vector2D | Vector3D)[]): LatexExportResult {
  if (!vectors || vectors.length === 0) {
    return { latex: '', preamble: [], packages: ['amsmath'] };
  }
  const lines: string[] = [];
  const packages = ['amsmath'];
  if (this.config.includeComments) { lines.push('% Vectors'); }
  const matrixEnv = this.config.usePmatrix ? 'pmatrix' : 'bmatrix';

  for (const vector of vectors) {
    const x = this.formatNumber(vector.x);
    const y = this.formatNumber(vector.y);
    const is3D = 'z' in vector && vector.z !== undefined;
    const z = is3D ? this.formatNumber((vector as Vector3D).z) : '';
    const comment = this.config.includeComments
      ? `\\quad \\text{// } ${vector.name || vector.id}` : '';
    const varName = this.getValidIdentifier(vector.name, vector.id, 'v');

    if (this.config.vectorFormat === 'column') {
      if (is3D) {
        lines.push(`\\vec{${varName}} = \\begin{${matrixEnv}} ${x} \\\\ ${y} \\\\ ${z} \\end{${matrixEnv}}${comment}`);
      } else {
        lines.push(`\\vec{${varName}} = \\begin{${matrixEnv}} ${x} \\\\ ${y} \\end{${matrixEnv}}${comment}`);
      }
    } else {
      // ... row format branch with & separators
    }
  }
  return { latex: this.wrapMath(lines.join('\n')), preamble: this.getPreamble('Vectors', vectors.length), packages };
}

exportMatrices(matrices: Matrix3x3[]): LatexExportResult {
  // ... early return for empty input
  const matrixEnv = this.config.usePmatrix ? 'pmatrix' : 'bmatrix';
  for (const matrix of matrices) {
    const comment = this.config.includeComments
      ? `\\quad \\text{// } ${matrix.name || matrix.id}` : '';
    const varName = this.getValidIdentifier(matrix.name, matrix.id, 'M');
    const m = this.formatMatrix(matrix);
    lines.push(`${varName} = \\begin{${matrixEnv}}
 ${m[0][0]} & ${m[0][1]} & ${m[0][2]} \\\\
 ${m[1][0]} & ${m[1][1]} & ${m[1][2]} \\\\
 ${m[2][0]} & ${m[2][1]} & ${m[2][2]}
\\end{${matrixEnv}}${comment}`);
  }
  return { latex: this.wrapMath(lines.join('\n')), preamble: ..., packages };
}
```

_Code Annotations:_

- `exportVectors` selects `pmatrix` or `bmatrix` via `usePmatrix` config, and switches between column (`\\` row separator) and row (`&` column separator) vector format.
- `exportMatrices` uses `formatMatrix` to produce a 3×3 rounded array, then emits `\begin{...}` with `&` column and `\\` row delimiters.
- Both methods pass their output through `wrapMath()` for math-environment wrapping before returning.

### The Architecture Connection

LaTeX export connects the visual state to publication-ready typesetting. The `pmatrix` (parenthesized) style is standard for linear algebra textbooks, while `bmatrix` (bracketed) is common in computing contexts. The configurable style accommodates both conventions.

### The 'Why'

**Configurable matrix style:** `matrixStyle: 'pmatrix' | 'bmatrix'` lets users match their target publication's convention without post-editing the generated LaTeX.

---

## Block 2: Pi Fraction Detection & Smart Formatting

### The Logic

`tryPiFraction(value)` tests if a number is a rational multiple of $\pi$ by checking `value / Math.PI` against common fractions ($1, \frac{1}{2}, \frac{1}{3}, \frac{1}{4}, \frac{1}{6}, \frac{2}{3}, \frac{3}{4}, \frac{3}{2}, \frac{5}{4}, \frac{5}{6}$). If matched, returns LaTeX like `\frac{\pi}{3}` instead of the decimal approximation `1.047198`.

```typescript
private transformationToEquation(t: Transformation): string {
  switch (t.type.toLowerCase()) {
    case 'rotate': {
      const angle = t.params.angle ?? 0;
      const theta = this.formatNumber(angle);
      const displayAngle = this.formatNumber((angle * 180) / Math.PI, 1) + '^\\circ';
      const varName = this.getValidIdentifier(t.name, t.id, 'T');
      return `${varName} = \\text{Rotate}(${displayAngle})`;
    }
    case 'scale': {
      const sx = this.formatNumber(t.params.sx ?? 1);
      const sy = this.formatNumber(t.params.sy ?? 1);
      const varName = this.getValidIdentifier(t.name, t.id, 'T');
      return `${varName} = \\text{Scale}(${sx}, ${sy})`;
    }
    // ... translate, shear, reflect, default cases
  }
}

toDocument(content: LatexExportResult, options?: { title?: string; author?: string }): string {
  const title = options?.title ?? 'Linear Algebra Export';
  const author = options?.author ?? '';
  return `\\documentclass{article}
${content.preamble.join('\n')}

\\title{${title}}
${author ? `\\author{${author}}` : ''}

\\begin{document}

\\maketitle

${content.latex}

\\end{document}`;
}
```

_Code Annotations:_

- `transformationToEquation` converts each transformation type into a named LaTeX equation — rotation uses degree display with `^\\circ`, scale/translate/shear use formatted scalar parameters.
- `toDocument` wraps a `LatexExportResult` in a full `\documentclass{article}` shell with preamble, title, and `\maketitle`, producing a standalone compilable LaTeX file.
- The `\\circ` suffix in rotate converts radians to degrees for human readability in the typeset output.

### The Math Connection

Eigenvalues and rotation angles frequently involve $\pi$: for instance, rotation by 60° gives $\lambda = e^{i\pi/3}$. Replacing `1.047198` with `\frac{\pi}{3}` recovers the exact mathematical expression that the decimal obscures.

### The 'Why'

**Pi fraction table over symbolic computation:** A lookup table of common fractions is faster and more predictable than a full symbolic simplification engine. The table covers the angles that arise in eigendecompositions of common rotation/reflection matrices.

---

## Block 3: Math Environment Wrapping

### The Logic

`wrapInMathMode(latex, mode)` wraps output in the specified math environment: `inline` → `$...$`, `display` → `$$...$$`, `equation` → `\begin{equation}...\end{equation}`, `none` → raw LaTeX. `equationLabel` option adds `\label{...}` inside equation environments.

```typescript
private formatNumber(num: number, precision?: number): string {
  const digits = precision ?? this.config.precision;
  const rounded = Math.round(num * Math.pow(10, digits)) / Math.pow(10, digits);
  if (rounded === 0) return '0';
  if (rounded === 1) return '1';
  if (rounded === -1) return '-1';
  // Format pi fractions for common angles
  if (Math.abs(num - Math.PI / 2) < 0.0001) return '\\frac{\\pi}{2}';
  if (Math.abs(num - Math.PI) < 0.0001) return '\\pi';
  if (Math.abs(num - Math.PI / 4) < 0.0001) return '\\frac{\\pi}{4}';
  if (Math.abs(num - Math.PI / 3) < 0.0001) return '\\frac{\\pi}{3}';
  if (Math.abs(num - Math.PI / 6) < 0.0001) return '\\frac{\\pi}{6}';
  return rounded.toString();
}

private getValidIdentifier(name: string | undefined, id: string, prefix: string): string {
  if (name) {
    let sanitized = name.replace(/[^a-zA-Z0-9_]/g, '_');
    if (/^[0-9]/.test(sanitized)) { sanitized = `${prefix}_{${sanitized}}`; }
    if (sanitized.length === 1) { return sanitized; }
    return `\\text{${sanitized}}`;
  }
  return `${prefix}_{${id.replace(/[^a-zA-Z0-9_]/g, '_')}}`;
}

private wrapMath(content: string): string {
  if (!content.trim()) return '';
  switch (this.config.mathEnv) {
    case 'inline':  return `$${content}$`;
    case 'align':   return `\\begin{align}\n${content}\n\\end{align}`;
    case 'gather':  return `\\begin{gather}\n${content}\n\\end{gather}`;
    case 'equation':
    default:        return `\\begin{equation}\n${content}\n\\end{equation}`;
  }
}
```

_Code Annotations:_

- `formatNumber` handles special cases (0, 1, -1) before pi-fraction detection, then falls back to standard rounding. The tolerance `0.0001` is hardcoded for pi-fraction matching.
- `getValidIdentifier` differs from ExportCode's version: single-letter names are returned bare (e.g., `A`, `v`), while multi-letter names are wrapped in `\text{...}` for LaTeX rendering.
- `wrapMath` supports four math environments — `inline`, `align`, `gather`, and `equation` (default) — each producing the corresponding LaTeX delimiter pair.

### The 'Why'

**Flexible wrapping modes:** Different consumers need different wrapping — inline for paragraphs, display for standalone formulas, equation for numbered references, and none for embedding in existing math blocks.

---

## Key Functions & Methods

| Method                               | Description                           |
| ------------------------------------ | ------------------------------------- |
| `generate(state)`                    | Generate LaTeX for all state entities |
| `toMatrix(m, style?)`                | Convert Mat2x2/Mat3x3 to LaTeX        |
| `toVector(v)`                        | Convert Vec2/Vec3 to column LaTeX     |
| `tryPiFraction(value)`               | Attempt pi-fraction simplification    |
| `wrapInMathMode(latex, mode)`        | Wrap in appropriate math delimiters   |
| `getConfig()` / `setConfig(partial)` | Configuration access                  |

## System Dependencies

- `Vec2`, `Mat2x2`, `Vec3D`, `Mat3x3` types from `../../lib/math/types`
- `ComputedResult` / `ComputedResult3D` for result data

## ⚠️ Edge Cases & Stability Concerns

- **Pi fraction false positives:** Values coincidentally close to $\pi/6$ (within tolerance) will be formatted as pi fractions even if they aren't mathematically related to $\pi$.
- **Complex entries:** LaTeX for complex eigenvalues uses `i` for imaginary unit; no option for `j` convention (engineering).
- **No matrix alignment:** Generated LaTeX assumes all entries are similar width; no `&` alignment tuning for mixed-width columns.
