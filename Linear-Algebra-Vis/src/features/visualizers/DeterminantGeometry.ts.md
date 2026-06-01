---
aliases:
  - DeterminantGeometry.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - determinant
  - canvas-2d
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[SpanShading.ts]]'
tests: []
tested_by: []
---

# 📐 Determinant Geometry — Parallelogram Area

**Path:** `src/features/visualizers/DeterminantGeometry.ts`
**Role:** Visualizes the determinant of a 2×2 matrix as the signed area of the parallelogram formed by its column vectors.

---

## Block 1: Matrix State & Determinant Computation

### The Logic

`DeterminantGeometry2D` stores a `Mat2x2` (default: identity). `setMatrix(matrix)` updates the matrix; `getDeterminant()` computes $ad - bc$; `getArea()` returns $|\det(A)|$. The 9-option `DeterminantConfig` controls visual properties (area fill, vector display, grid, colors, opacity, labels, font size).

```typescript
setMatrix(matrix: Mat2x2): void {
  this.matrix = matrix;
}

getDeterminant(): number {
  return this.matrix.a * this.matrix.d - this.matrix.b * this.matrix.c;
}

getArea(): number {
  return Math.abs(this.getDeterminant());
}
```

_Code Annotations:_

- `setMatrix` is a simple setter with no re-computation — `getDeterminant` and `getArea` compute on demand, which is fine since the formula is O(1).
- `getArea` wraps `getDeterminant` with `Math.abs`, cleanly separating the signed and unsigned views of the same value.
- No guard for degenerate matrices is needed: the formulas handle zero-determinant cases naturally.

### The Math Connection

For $A = \begin{bmatrix} a & b \\ c & d \end{bmatrix}$, the column vectors are $\vec{v}_1 = \begin{bmatrix} a \\ c \end{bmatrix}$ and $\vec{v}_2 = \begin{bmatrix} b \\ d \end{bmatrix}$. The determinant $\det(A) = ad - bc$ gives the **signed** area of the parallelogram spanned by $\vec{v}_1, \vec{v}_2$. A negative determinant means orientation is reversed.

### The 'Why'

**Separating det and area:** `getDeterminant()` returns the signed value for orientation analysis; `getArea()` returns the absolute value for geometric display. This preserves orientation information.

---

## Block 2: Parallelogram & Vector Rendering

### The Logic

Render order: `clear → grid → parallelogram → vectors`. The parallelogram has 4 vertices: origin $(0,0)$, $\vec{v}_1$, $\vec{v}_1 + \vec{v}_2$, $\vec{v}_2$. Y-axis is inverted for Canvas2D (`-this.matrix.c * scale`). `drawArrow` renders 10px arrowheads at 30° opening.

```typescript
render(): void {
  const { width, height } = this.canvas;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = Math.min(width, height) / 6;

  this.ctx.clearRect(0, 0, width, height);

  if (this.config.showGrid) {
    this.drawGrid(centerX, centerY, scale);
  }
  if (this.config.showArea) {
    this.drawParallelogram(centerX, centerY, scale);
  }
  if (this.config.showVectors) {
    this.drawVectors(centerX, centerY, scale);
  }
}

// ...

private drawParallelogram(centerX: number, centerY: number, scale: number): void {
  // Column vectors
  const v1 = {
    x: this.matrix.a * scale,
    y: -this.matrix.c * scale,  // Invert y for canvas coords
  };
  const v2 = {
    x: this.matrix.b * scale,
    y: -this.matrix.d * scale,
  };

  // Parallelogram vertices
  const origin = { x: centerX, y: centerY };
  const p1 = { x: centerX + v1.x, y: centerY + v1.y };
  const p2 = { x: centerX + v1.x + v2.x, y: centerY + v1.y + v2.y };
  const p3 = { x: centerX + v2.x, y: centerY + v2.y };

  this.ctx.beginPath();
  this.ctx.moveTo(origin.x, origin.y);
  this.ctx.lineTo(p1.x, p1.y);
  this.ctx.lineTo(p2.x, p2.y);
  this.ctx.lineTo(p3.x, p3.y);
  this.ctx.closePath();

  this.ctx.fillStyle = this.config.color;
  this.ctx.fill();
  this.ctx.strokeStyle = this.config.vectorColor;
  this.ctx.lineWidth = 2;
  this.ctx.stroke();
}
```

_Code Annotations:_

- The y-negation (`-this.matrix.c * scale`) is applied at the vertex-computation level, not via a canvas transform, keeping the coordinate system untainted.
- `fillStyle` uses the `color` config (default `rgba(100, 149, 237, 0.5)`) while `strokeStyle` uses `vectorColor` for the border — independent control of fill and outline.
- The parallelogram is closed with `closePath()` before fill+stroke, ensuring the fourth edge is drawn.

### The Math Connection

The parallelogram vertices trace $\{ c_1\vec{v}_1 + c_2\vec{v}_2 : 0 \le c_1, c_2 \le 1 \}$ — the image of the unit square under transformation $A$.

### The 'Why'

**Y-axis inversion:** Canvas2D y increases downward; the negation ensures vectors point in the correct mathematical direction without modifying state.

---

## Block 3: Vector Drawing

### The Logic

`drawVectors` extracts the two column vectors (with y-inverted canvas coordinates) and passes them to `drawArrow`. Labels show "v1" and "v2" offset 10px to the right. `drawArrow` renders the shaft and a 10px triangular arrowhead at a 30-degree half-opening.

```typescript
private drawVectors(centerX: number, centerY: number, scale: number): void {
  const v1 = {
    x: this.matrix.a * scale,
    y: -this.matrix.c * scale,
  };
  const v2 = {
    x: this.matrix.b * scale,
    y: -this.matrix.d * scale,
  };

  // Vector 1
  this.drawArrow(centerX, centerY, centerX + v1.x, centerY + v1.y, this.config.vectorColor);
  // Vector 2
  this.drawArrow(centerX, centerY, centerX + v2.x, centerY + v2.y, this.config.vectorColor);

  // Labels
  if (this.config.showLabels) {
    this.ctx.font = `${this.config.fontSize}px sans-serif`;
    this.ctx.fillStyle = this.config.vectorColor;
    this.ctx.fillText('v₁', centerX + v1.x + 10, centerY + v1.y);
    this.ctx.fillText('v₂', centerX + v2.x + 10, centerY + v2.y);
  }
}

// ...

private drawArrow(x1: number, y1: number, x2: number, y2: number, color: string): void {
  const headLen = 10;
  const angle = Math.atan2(y2 - y1, x2 - x1);

  this.ctx.beginPath();
  this.ctx.moveTo(x1, y1);
  this.ctx.lineTo(x2, y2);
  this.ctx.strokeStyle = color;
  this.ctx.lineWidth = 2;
  this.ctx.stroke();

  // Arrowhead
  this.ctx.beginPath();
  this.ctx.moveTo(x2, y2);
  this.ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6),
                   y2 - headLen * Math.sin(angle - Math.PI / 6));
  this.ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6),
                   y2 - headLen * Math.sin(angle + Math.PI / 6));
  this.ctx.closePath();
  this.ctx.fillStyle = color;
  this.ctx.fill();
}
```

_Code Annotations:_

- Both vectors re-derive `v1`/`v2` from `this.matrix` (same y-negation as `drawParallelogram`), ensuring consistent coordinate mapping.
- Labels are placed 10px to the right of the arrow tip — sufficient for short vectors but may overlap for near-vertical vectors.
- `drawArrow` uses `lineWidth = 2` (thinner than the parallelogram border) so arrows remain subordinate to the area fill visually.

---

## Key Functions & Methods

| Method              | Description                                  |
| ------------------- | -------------------------------------------- |
| `setMatrix(matrix)` | Set the 2×2 matrix to visualize              |
| `getDeterminant()`  | Compute signed determinant                   |
| `getArea()`         | Compute absolute area                        |
| `render()`          | Draw grid, parallelogram, and column vectors |

## System Dependencies

- `Mat2x2` type from `../../lib/math/types`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Zero determinant:** Parallelogram collapses to a line — fill becomes invisible but stroke still shows the degenerate case.
- **Negative determinant:** Area is filled regardless of sign; only `getDeterminant()` preserves the sign.
