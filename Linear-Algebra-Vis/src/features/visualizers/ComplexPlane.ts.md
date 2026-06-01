---
aliases:
  - ComplexPlane.ts
tags:
  - blueprint
  - feature
  - geometry
  - complex-analysis
  - canvas-2d
  - argand
type: file
related:
  - '[[ComplexPlane3D.ts]]'
tests: []
tested_by: []
---

# 🔵 Complex Plane — Argand Diagram

**Path:** `src/features/visualizers/ComplexPlane.ts`
**Role:** Renders complex numbers as points/vectors on the 2D Argand plane with phase arc visualization.

---

## Block 1: Configuration & Point Management

### The Logic

The `ComplexPlane` class wraps an HTMLCanvasElement with 10 configurable `ComplexConfig` options (`showAxes`, `showGrid`, `showLabels`, `showPhase`, `pointColor`, `axisColor`, `gridColor`, `phaseColor`, `opacity`, `fontSize`). Points are stored as `ComplexPoint[]` with `{ real, imag, label? }`.

`addPoint(real, imag, label?)` pushes to the internal array; `clearPoints()` resets; `setPoints()` replaces entirely. `getPointResult(index)` computes magnitude $r = \sqrt{\text{real}^2 + \text{imag}^2}$ and phase $\theta = \text{atan2}(\text{imag}, \text{real})$, returning a `ComplexResult`.

```typescript
addPoint(real: number, imag: number, label?: string): void {
  this.points.push({ real, imag, label });
}

clearPoints(): void {
  this.points = [];
}

setPoints(points: ComplexPoint[]): void {
  this.points = points;
}

// ...

getPointResult(index: number): ComplexResult | null {
  if (index < 0 || index >= this.points.length) return null;
  const point = this.points[index];
  const mag = Math.sqrt(point.real * point.real + point.imag * point.imag);
  const theta = Math.atan2(point.imag, point.real);

  return {
    point,
    magnitude: mag,
    phase: theta,
    polar: { r: mag, theta },
  };
}
```

_Code Annotations:_

- `getPointResult` returns `null` for out-of-bounds indices rather than throwing, keeping render loops safe.
- Both `magnitude` and `polar.r` carry the same value; the duplication provides convenience access whether the consumer thinks in Cartesian or polar terms.
- `setPoints` replaces the entire array (no merge), making it suitable for resetting the plot with a new dataset.

### The Math Connection

The Argand plane maps $z = a + bi$ to Cartesian point $(a, b)$ where the horizontal axis is $\text{Re}(z)$ and the vertical axis is $\text{Im}(z)$. Polar representation $z = r \, e^{i\theta}$ uses:

$$r = |z| = \sqrt{a^2 + b^2}, \quad \theta = \arg(z) = \arctan2(b, a)$$

### The 'Why'

**Raw data arrays, no reactivity:** Points are stored as plain arrays rather than observables because this class is called from the animation loop — no React reconciliation needed. `Required<ComplexConfig>` ensures all 10 properties are always defined.

---

## Block 2: Rendering Pipeline

### The Logic

Render order: `clear → grid → axes → points (with phase arcs) → labels`. The `scale = Math.min(width, height) / 6` determines world-to-pixel ratio. `drawPoint` renders a vector line from origin, a filled circle at the position, and optionally a phase arc via `ctx.arc(centerX, centerY, 20, 0, angle, angle < 0)`. Axes extend `3 * scale` from center with arrowheads.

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
  if (this.config.showAxes) {
    this.drawAxes(centerX, centerY, scale);
  }

  for (let i = 0; i < this.points.length; i++) {
    this.drawPoint(centerX, centerY, scale, this.points[i], i);
  }

  if (this.config.showLabels) {
    this.drawLabels(width, height);
  }
}

// ...

private drawGrid(centerX: number, centerY: number, scale: number): void {
  const { width, height } = this.canvas;
  this.ctx.strokeStyle = this.config.gridColor;
  this.ctx.lineWidth = 1;
  // Vertical lines
  for (let x = centerX % scale; x < width; x += scale) {
    this.ctx.beginPath();
    this.ctx.moveTo(x, 0);
    this.ctx.lineTo(x, height);
    this.ctx.stroke();
  }
  // ... horizontal lines follow same pattern
}

// ...

private drawAxes(centerX: number, centerY: number, scale: number): void {
  this.ctx.strokeStyle = this.config.axisColor;
  this.ctx.lineWidth = 2;

  // Real axis (horizontal)
  this.ctx.beginPath();
  this.ctx.moveTo(centerX - scale * 3, centerY);
  this.ctx.lineTo(centerX + scale * 3, centerY);
  this.ctx.stroke();

  // Imaginary axis (vertical)
  this.ctx.beginPath();
  this.ctx.moveTo(centerX, centerY - scale * 3);
  this.ctx.lineTo(centerX, centerY + scale * 3);
  this.ctx.stroke();

  // Axis labels
  this.ctx.font = `${this.config.fontSize}px sans-serif`;
  this.ctx.fillStyle = this.config.axisColor;
  this.ctx.textAlign = 'center';
  this.ctx.fillText('Re', centerX + scale * 2.8, centerY + 20);
  this.ctx.fillText('Im', centerX - 20, centerY - scale * 2.8);

  // Arrow heads
  this.drawArrowhead(centerX + scale * 3, centerY, 0, this.config.axisColor);
  this.drawArrowhead(centerX, centerY - scale * 3, -Math.PI / 2, this.config.axisColor);
}
```

_Code Annotations:_

- `scale` divides the shorter canvas dimension by 6, giving roughly 3 units of visible space per direction from center.
- Axes are drawn last in the grid phase (thicker, darker), so they overlay finer grid lines.
- Arrowheads are placed at the positive ends of both axes; the imaginary axis arrowhead angle is `-Math.PI / 2` (pointing upward in canvas coords).

### The Math Connection

The phase arc visualizes $\arg(z)$ — the angle between the positive real axis and the vector. Drawing a small circular arc from $0$ to $\theta$ provides geometric intuition for the complex argument.

### The 'Why'

**Fixed-radius phase arc:** The arc uses constant `radius = 20px` regardless of vector magnitude, keeping the angle indicator visible even for very short vectors.

---

## Block 3: Visual Details — Point, Phase Arc & Arrowhead

### The Logic

`drawPoint` renders a vector line from the origin to the complex number, a filled 6px circle at the tip, and an optional phase arc. `drawPhaseArc` draws a 20px-radius arc from angle 0 to the computed argument, with the `counterclockwise` flag set when the angle is negative. `drawArrowhead` renders an 8px triangular head for axis arrows.

```typescript
private drawPoint(
  centerX: number, centerY: number, scale: number,
  point: ComplexPoint, index: number
): void {
  const x = centerX + point.real * scale;
  const y = centerY + point.imag * scale;

  // Draw vector from origin
  this.ctx.globalAlpha = this.config.opacity;
  this.ctx.beginPath();
  this.ctx.moveTo(centerX, centerY);
  this.ctx.lineTo(x, y);
  this.ctx.strokeStyle = this.config.pointColor;
  this.ctx.lineWidth = 2;
  this.ctx.stroke();

  // Draw point
  this.ctx.beginPath();
  this.ctx.arc(x, y, 6, 0, Math.PI * 2);
  this.ctx.fillStyle = this.config.pointColor;
  this.ctx.fill();

  if (this.config.showPhase) {
    this.drawPhaseArc(centerX, centerY, scale, point);
  }
  this.ctx.globalAlpha = 1;
  // ... label rendering
}

// ...

private drawPhaseArc(
  centerX: number, centerY: number, scale: number, point: ComplexPoint
): void {
  const angle = Math.atan2(point.imag, point.real);
  const radius = 20;

  this.ctx.beginPath();
  this.ctx.arc(centerX, centerY, radius, 0, angle, angle < 0);
  this.ctx.strokeStyle = this.config.phaseColor;
  this.ctx.lineWidth = 2;
  this.ctx.stroke();

  // Phase label
  this.ctx.fillStyle = this.config.phaseColor;
  this.ctx.font = `${this.config.fontSize - 2}px sans-serif`;
  this.ctx.textAlign = 'center';
  const labelX = centerX + radius * 1.3 * Math.cos(angle / 2);
  const labelY = centerY + radius * 1.3 * Math.sin(angle / 2);
  this.ctx.fillText('θ', labelX, labelY);
}

// ...

private drawArrowhead(x: number, y: number, angle: number, color: string): void {
  const headLen = 8;

  this.ctx.beginPath();
  this.ctx.moveTo(x, y);
  this.ctx.lineTo(x - headLen * Math.cos(angle - Math.PI / 6),
                   y - headLen * Math.sin(angle - Math.PI / 6));
  this.ctx.lineTo(x - headLen * Math.cos(angle + Math.PI / 6),
                   y - headLen * Math.sin(angle + Math.PI / 6));
  this.ctx.closePath();
  this.ctx.fillStyle = color;
  this.ctx.fill();
}
```

_Code Annotations:_

- In `drawPoint`, the y-coordinate uses `centerY + point.imag * scale` (positive y downward in canvas), which means the imaginary axis grows downward on screen — the `drawAxes` method negates this by drawing the "Im" label above center.
- `drawPhaseArc` passes `angle < 0` as the `counterclockwise` parameter to `ctx.arc`, so negative-phase points sweep the short way around.
- The theta label is placed at `cos(angle / 2)`, `sin(angle / 2)` — halfway along the arc — for natural positioning.

---

## Key Functions & Methods

| Method                                | Description                              |
| ------------------------------------- | ---------------------------------------- |
| `addPoint(real, imag, label?)`        | Add a complex number to the plot         |
| `clearPoints()` / `setPoints(points)` | Manage point collection                  |
| `getPointResult(index)`               | Compute magnitude and phase for a point  |
| `render()`                            | Draw the full Argand plane visualization |

## System Dependencies

- `Complex` type, `add`, `multiply`, `divide`, `magnitude`, `argument`, `toPolar` from `../../lib/math/complex`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Empty points:** `render()` draws only grid/axes when points is empty — no crash.
- **Phase arc for origin:** `Math.atan2(0, 0)` returns `0`, rendering a zero-angle arc — degenerate but non-crashing.
