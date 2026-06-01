---
aliases:
  - ProjectionSnapper.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - projection
  - orthogonal
  - canvas-2d
type: file
related:
  - '[[vector2d.ts]]'
  - '[[LeastSquaresViz.ts]]'
tests: []
tested_by: []
---

# 🎯 Projection Snapper — Orthogonal Projection

**Path:** `src/features/visualizers/ProjectionSnapper.ts`
**Role:** Visualizes the orthogonal projection of a vector onto another vector, showing the projection, residual (error), and orthogonality relationship.

---

## Block 1: Projection Computation

### The Logic

`computeProjection()` calculates $\text{proj}_{\vec{u}}(\vec{v}) = \frac{\vec{v} \cdot \vec{u}}{\|\vec{u}\|^2}\vec{u}$. `getResult()` additionally computes the residual $\vec{r} = \vec{v} - \text{proj}_{\vec{u}}(\vec{v})$, the scalar coefficient, and an orthogonality check $|\vec{r} \cdot \text{proj}| < 10^{-6}$.

```typescript
private computeProjection(): Vec2 {
  const dot = this.original.x * this.onto.x + this.original.y * this.onto.y;
  const magSq = this.onto.x * this.onto.x + this.onto.y * this.onto.y;

  if (magSq < 1e-10) {
    return { x: 0, y: 0 };
  }

  const scalar = dot / magSq;
  return {
    x: scalar * this.onto.x,
    y: scalar * this.onto.y,
  };
}

// ...

getResult(): ProjectionResult {
  const projection = this.computeProjection();
  const residual = {
    x: this.original.x - projection.x,
    y: this.original.y - projection.y,
  };

  // Scalar projection coefficient
  const dot = this.original.x * this.onto.x + this.original.y * this.onto.y;
  const magSq = this.onto.x * this.onto.x + this.onto.y * this.onto.y;
  const scalar = magSq > 1e-10 ? dot / magSq : 0;

  // Check orthogonality: residual · projection should be ~0
  const isOrthogonal =
    Math.abs(residual.x * projection.x + residual.y * projection.y) < 1e-6;

  return { original: this.original, onto: this.onto, projection,
           residual, scalar, isOrthogonal };
}
```

_Code Annotations:_

- `computeProjection` guards against zero-length `onto` with `magSq < 1e-10`, returning the zero vector instead of dividing by zero.
- `getResult` recomputes the dot/magSq for the scalar separately from `computeProjection` to keep the projection method stateless and testable.
- The orthogonality check uses `1e-6` as tolerance — stricter than the zero-vector guard but lenient enough for typical float rounding.

### The Math Connection

$$\text{proj}_{\vec{u}}(\vec{v}) = \left(\frac{\vec{v} \cdot \vec{u}}{\|\vec{u}\|^2}\right)\vec{u}$$

The residual $\vec{r} = \vec{v} - \text{proj}$ is always perpendicular to $\vec{u}$: $\vec{r} \cdot \vec{u} = 0$. This decomposition $\vec{v} = \text{proj} + \vec{r}$ with $\text{proj} \perp \vec{r}$ is the fundamental projection theorem.

### The 'Why'

**Orthogonality verification:** The `isOrthogonal` flag in `ProjectionResult` serves as a numerical sanity check. Floating-point rounding can cause $\vec{r} \cdot \text{proj} \neq 0$ in practice; the $10^{-6}$ threshold catches significant violations.

---

## Block 2: Visualization with Right Angle Marker

### The Logic

Render order: `clear → grid → onto-line (dashed) → residual (dashed arrow) → projection (solid arrow) → original vector → right angle marker → info`. The "onto-line" extends infinitely through origin in the direction of $\vec{u}$ using `setLineDash([5, 5])`. The right angle marker draws a 15px square corner at the projection endpoint.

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

  const result = this.getResult();

  this.drawOntoLine(centerX, centerY, scale);

  if (this.config.showResidual) {
    this.drawResidual(centerX, centerY, scale, result);
  }
  if (this.config.showProjection) {
    this.drawProjection(centerX, centerY, scale, result);
  }
  // ... draw original, right angle, info
}

// ...

private drawOntoLine(centerX: number, centerY: number, scale: number): void {
  const length = scale * 3;
  const angle = Math.atan2(this.onto.y, this.onto.x);

  this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.3)';
  this.ctx.lineWidth = 2;
  this.ctx.setLineDash([5, 5]);

  this.ctx.beginPath();
  this.ctx.moveTo(centerX - length * Math.cos(angle), centerY - length * Math.sin(angle));
  this.ctx.lineTo(centerX + length * Math.cos(angle), centerY + length * Math.sin(angle));
  this.ctx.stroke();

  this.ctx.setLineDash([]);
}

// ...

private drawProjection(
  centerX: number, centerY: number, scale: number, result: ProjectionResult
): void {
  const endX = centerX + result.projection.x * scale;
  const endY = centerY + result.projection.y * scale;

  this.ctx.globalAlpha = this.config.opacity;
  this.drawArrow(centerX, centerY, endX, endY, this.config.projectionColor, 3);
  this.ctx.globalAlpha = 1;

  if (this.config.showLabels) {
    this.ctx.fillStyle = this.config.projectionColor;
    this.ctx.font = '14px sans-serif';
    this.ctx.fillText('proj', endX + 10, endY + 20);
  }
}
```

_Code Annotations:_

- `drawOntoLine` stretches `scale * 3` in both directions from center, simulating an infinite line through origin.
- The onto-line uses `rgba(…, 0.3)` for a faded appearance so the primary projection vector stands out.
- `drawProjection` wraps the arrow in `globalAlpha` opacity, then resets to 1 before drawing labels.

### The Math Connection

The right angle symbol (⊥) at the foot of the projection is the geometric hallmark of orthogonality — confirming $\vec{r} \perp \text{proj}$. This is the visual proof that projection decomposes the space into $\text{span}(\vec{u}) \oplus \text{span}(\vec{u})^\perp$.

### The 'Why'

**Residual rendered as dashed:** Dashed line distinguishes the error/residual from the primary projection vector, following the mathematical convention that auxiliary constructions use lighter line styles.

---

## Block 3: Visual Details — Right Angle & Arrow

### The Logic

The right angle marker draws two short segments from the projection endpoint: one along the `onto` direction and one perpendicular. `drawArrow` renders a shaft line plus a triangular arrowhead (10px, 30-degree opening). It accepts an optional `dashed` flag for the residual style.

```typescript
private drawRightAngle(
  centerX: number, centerY: number, scale: number, result: ProjectionResult
): void {
  const resMag = Math.sqrt(result.residual.x ** 2 + result.residual.y ** 2);
  if (resMag < 0.1) return;

  const projX = centerX + result.projection.x * scale;
  const projY = centerY + result.projection.y * scale;

  const size = 15;
  const angle = Math.atan2(this.onto.y, this.onto.x);
  const perpAngle = angle + Math.PI / 2;

  this.ctx.strokeStyle = this.config.residualColor;
  this.ctx.lineWidth = 1;

  this.ctx.beginPath();
  this.ctx.moveTo(projX - size * Math.cos(angle), projY - size * Math.sin(angle));
  this.ctx.lineTo(projX, projY);
  this.ctx.lineTo(projX + size * Math.cos(perpAngle), projY + size * Math.sin(perpAngle));
  this.ctx.stroke();
}

// ...

private drawResidual(
  centerX: number, centerY: number, scale: number, result: ProjectionResult
): void {
  const startX = centerX + result.projection.x * scale;
  const startY = centerY + result.projection.y * scale;
  const endX = centerX + this.original.x * scale;
  const endY = centerY + this.original.y * scale;

  this.ctx.globalAlpha = this.config.opacity;
  this.drawArrow(startX, startY, endX, endY, this.config.residualColor, 2, true);
  this.ctx.globalAlpha = 1;
  // ... label
}

// ...

private drawArrow(
  x1: number, y1: number, x2: number, y2: number,
  color: string, lineWidth: number, dashed: boolean = false
): void {
  const headLen = 10;
  const angle = Math.atan2(y2 - y1, x2 - x1);

  this.ctx.beginPath();
  this.ctx.moveTo(x1, y1);
  this.ctx.lineTo(x2, y2);
  this.ctx.strokeStyle = color;
  this.ctx.lineWidth = lineWidth;
  if (dashed) { this.ctx.setLineDash([5, 5]); }
  this.ctx.stroke();
  this.ctx.setLineDash([]);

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

- `drawRightAngle` skips drawing when `resMag < 0.1` — the residual is too small for a meaningful right-angle indicator.
- The perpendicular direction is computed as `angle + Math.PI / 2` from the onto-line angle.
- `drawArrow` resets `setLineDash([])` unconditionally after the shaft, so subsequent draws always start with solid lines.

---

## Key Functions & Methods

| Method                       | Description                                           |
| ---------------------------- | ----------------------------------------------------- |
| `setVectors(original, onto)` | Set the two input vectors                             |
| `getResult()`                | Get projection, residual, scalar, orthogonality check |
| `render()`                   | Draw full projection visualization                    |

## System Dependencies

- `Vec2` type from `../../lib/math/types`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Zero target vector:** `magSq < 1e-10` returns zero projection — no crash.
- **Small residual:** Right angle marker skipped when $\|\vec{r}\| < 0.1$ (residual too small to draw meaningfully).
