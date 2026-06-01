---
aliases:
  - SpanShading.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - span
  - linear-combination
  - canvas-2d
type: file
related:
  - '[[vector2d.ts]]'
  - '[[DeterminantGeometry.ts]]'
tests: []
tested_by: []
---

# 🟣 Span Shading — Linear Combination Region

**Path:** `src/features/visualizers/SpanShading.ts`
**Role:** Visualizes the span of two 2D vectors as a semi-transparent parallelogram representing all linear combinations $c_1\vec{v}_1 + c_2\vec{v}_2$.

---

## Block 1: Span Computation

### The Logic

`setVectors(v1, v2)` stores two `Vec2` spanning vectors. `getResult()` computes the parallelogram area via the 2D cross product $|v_1.x \cdot v_2.y - v_1.y \cdot v_2.x|$ and determines linear independence via `area > 1e-10`.

```typescript
setVectors(v1: Vec2, v2: Vec2): void {
  this.v1 = v1;
  this.v2 = v2;
}

// ...

getResult(): SpanResult {
  const area = Math.abs(this.v1.x * this.v2.y - this.v1.y * this.v2.x);
  return {
    v1: this.v1,
    v2: this.v2,
    area,
    isLinearlyIndependent: area > 1e-10,
  };
}
```

_Code Annotations:_

- `setVectors` is a simple setter — no recomputation happens until `getResult()` is called, keeping mutations cheap.
- The area formula `|x1*y2 - y1*x2|` is the absolute value of the 2D cross product (wedge product), which doubles as the linear-independence test.
- `1e-10` threshold avoids misclassifying near-collinear vectors as independent due to float noise.

### The Math Connection

The span $\text{Span}\{\vec{v}_1, \vec{v}_2\}$ is the set of all linear combinations $c_1\vec{v}_1 + c_2\vec{v}_2$. If $\vec{v}_1, \vec{v}_2$ are linearly independent (cross product $\ne 0$), the span is all of $\mathbb{R}^2$ and the parallelogram has nonzero area. If dependent, they span only a line.

### The 'Why'

**Cross product for independence:** The 2D wedge product $|\vec{v}_1 \times \vec{v}_2| = |x_1 y_2 - y_1 x_2|$ is both the area and the independence test — zero area means the vectors are collinear.

---

## Block 2: Parallelogram Rendering

### The Logic

`drawSpanRegion` renders the parallelogram with vertices: origin, $\vec{v}_1$, $\vec{v}_1+\vec{v}_2$, $\vec{v}_2$. The `hexToRgba` helper converts the `spanColor` hex to `rgba(r, g, b, spanOpacity)` for transparency. Two spanning vectors drawn as arrows in distinct colors (`vectorColor1`, `vectorColor2`).

```typescript
render(): void {
  const { width, height } = this.canvas;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = Math.min(width, height) / 4;

  this.ctx.clearRect(0, 0, width, height);

  if (this.config.showGrid) {
    this.drawGrid(centerX, centerY, scale);
  }
  if (this.config.showSpan) {
    this.drawSpanRegion(centerX, centerY, scale);
  }
  if (this.config.showVectors) {
    this.drawVectors(centerX, centerY, scale);
  }
  // ... draw info
}

// ...

private drawGrid(centerX: number, centerY: number, scale: number): void {
  const { width, height } = this.canvas;
  this.ctx.strokeStyle = this.config.gridColor;
  this.ctx.lineWidth = 1;

  // Vertical lines
  for (let x = centerX % scale; x < width; x += scale / 4) {
    this.ctx.beginPath();
    this.ctx.moveTo(x, 0);
    this.ctx.lineTo(x, height);
    this.ctx.stroke();
  }
  // ... horizontal lines, then axes in '#ccc' with lineWidth 2
}

// ...

private drawSpanRegion(centerX: number, centerY: number, scale: number): void {
  const v1x = this.v1.x * scale;
  const v1y = this.v1.y * scale;
  const v2x = this.v2.x * scale;
  const v2y = this.v2.y * scale;

  // Parallelogram vertices
  const origin = { x: centerX, y: centerY };
  const p1 = { x: centerX + v1x, y: centerY + v1y };
  const p2 = { x: centerX + v1x + v2x, y: centerY + v1y + v2y };
  const p3 = { x: centerX + v2x, y: centerY + v2y };

  this.ctx.beginPath();
  this.ctx.moveTo(origin.x, origin.y);
  this.ctx.lineTo(p1.x, p1.y);
  this.ctx.lineTo(p2.x, p2.y);
  this.ctx.lineTo(p3.x, p3.y);
  this.ctx.closePath();

  this.ctx.fillStyle = this.hexToRgba(this.config.spanColor, this.config.spanOpacity);
  this.ctx.fill();
  this.ctx.strokeStyle = this.config.spanColor;
  this.ctx.lineWidth = 2;
  this.ctx.stroke();
}
```

_Code Annotations:_

- `drawSpanRegion` traces the four vertices in order: origin → v1 → v1+v2 → v2, forming the parallelogram.
- `hexToRgba` converts the hex fill color to an rgba string using the separate `spanOpacity` value, keeping the fill semi-transparent.
- Grid lines at `scale / 4` spacing and thicker axes at `#ccc` give visual reference without competing with the shaded region.

### The 'Why'

**Separate opacity control:** `spanOpacity` (default 0.3) is independent from the vector colors. The translucent fill shows the span region without obscuring grid lines or other vectors beneath it.

---

## Block 3: Visual Elements — Vectors, Arrow & hexToRgba

### The Logic

`drawVectors` renders two arrows from the origin through $\vec{v}_1$ and $\vec{v}_2$ in their respective colors. `drawArrow` computes the shaft direction via `atan2` and draws a 10px triangular arrowhead at 30-degree opening. `hexToRgba` parses `#RRGGBB` into individual r, g, b byte values and formats an `rgba()` string.

```typescript
private drawVectors(centerX: number, centerY: number, scale: number): void {
  // Vector 1
  this.drawArrow(
    centerX, centerY,
    centerX + this.v1.x * scale,
    centerY + this.v1.y * scale,
    this.config.vectorColor1
  );
  // Vector 2
  this.drawArrow(
    centerX, centerY,
    centerX + this.v2.x * scale,
    centerY + this.v2.y * scale,
    this.config.vectorColor2
  );
}

// ...

private drawArrow(x1: number, y1: number, x2: number, y2: number, color: string): void {
  const headLen = 10;
  const angle = Math.atan2(y2 - y1, x2 - x1);

  this.ctx.beginPath();
  this.ctx.moveTo(x1, y1);
  this.ctx.lineTo(x2, y2);
  this.ctx.strokeStyle = color;
  this.ctx.lineWidth = 3;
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

// ...

private hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
```

_Code Annotations:_

- The arrowhead uses `Math.PI / 6` (30 degrees) for the half-opening angle, giving a 60-degree total opening.
- `hexToRgba` slices positions 1-3, 3-5, 5-7 of the hex string — assumes 6-digit `#RRGGBB` format (3-digit shorthand not supported).
- Vector arrows use `lineWidth = 3` so they remain visible against the semi-transparent parallelogram fill.

---

## Key Functions & Methods

| Method               | Description                                  |
| -------------------- | -------------------------------------------- |
| `setVectors(v1, v2)` | Set the two spanning vectors                 |
| `getResult()`        | Get area and linear independence status      |
| `render()`           | Draw grid, span region, and spanning vectors |

## System Dependencies

- `Vec2` type from `../../lib/math/types`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Linearly dependent vectors:** Parallelogram collapses to a line; area becomes 0; info shows "Linearly Dependent".
- **hexToRgba assumes 6-digit hex:** Only handles `#RRGGBB` format; 3-digit shorthand like `#F00` would produce invalid output.
