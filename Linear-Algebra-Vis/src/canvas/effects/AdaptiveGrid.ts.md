---
aliases:
  - AdaptiveGrid.ts
tags:
  - blueprint
  - canvas
  - effects
  - grid
  - adaptive
  - 1-2-5
  - zoom
type: file
related:
  - '[[niceStep.ts]]'
  - '[[InfiniteViewport.ts]]'
  - '[[CanvasRenderer.ts]]'
tests: []
tested_by: []
---

# 📐 Adaptive Grid — Zoom-Responsive Grid Lines

**Path:** `src/canvas/effects/AdaptiveGrid.ts`
**Role:** Renders a 2D coordinate grid that adapts spacing to zoom level using the 1-2-5 spacing algorithm, with major/minor grid lines, axis arrows, and coordinate labels.

---

## Block 1: 1-2-5 Spacing Algorithm

### The Logic

`computeStep(rawSpacing)` implements the 1-2-5 algorithm: given `rawSpacing` (pixels-per-unit at current zoom), compute $\log_{10}(\text{rawSpacing})$, normalize the mantissa, round to the nearest member of $\{1, 2, 5\}$, then scale back by the power of 10. `majorStep` applies this to the target pixel distance for major lines (default 80px). `minorStep = majorStep / 5` for subdivisions.

```typescript
setZoom(zoom: number): void {
  this.state.zoom = Math.max(0.1, zoom);
  this.updateVisibleRange();
}

setOffset(x: number, y: number): void {
  this.state.offsetX = x;
  this.state.offsetY = y;
  this.updateVisibleRange();
}

private updateVisibleRange(): void {
  const { width, height } = this.canvas;
  const halfWidth = width / 2 / this.state.zoom;
  const halfHeight = height / 2 / this.state.zoom;
  this.state.visibleRange = {
    minX: -halfWidth - this.state.offsetX,
    maxX: halfWidth - this.state.offsetX,
    minY: -halfHeight - this.state.offsetY,
    maxY: halfHeight - this.state.offsetY,
  };
}
```

_Code Annotations:_

- `setZoom` clamps zoom to a minimum of 0.1 (preventing division-by-zero in scale math) and immediately recomputes the visible coordinate range.
- `setOffset` updates pan state and likewise triggers `updateVisibleRange`.
- `updateVisibleRange` converts pixel-to-world bounds using `halfExtent / zoom`, then shifts by the current offset to get the world-space viewport.

### The Math Connection

The 1-2-5 sequence ensures that grid spacing always falls in the range $[1, 10) \times 10^k$ for some integer $k$. This means the ratio between consecutive zoom-level spacings never exceeds $\sqrt{10} \approx 3.16$, providing visually smooth transitions without either overly dense or overly sparse grids at any zoom.

### The 'Why'

**5 minor subdivisions:** Each major interval splits into 5 (not 4 or 10) minor lines because $1/5 = 0.2$ gives reasonable visual density. With 10 minor lines per major, the grid becomes too dense; with 4, too sparse.

---

## Block 2: Grid Line Rendering

### The Logic

`renderGrid(ctx, viewport)` computes visible range from `viewport.center` and `viewport.zoom`, then iterates over major and minor grid positions. Major lines: `strokeStyle = majorColor` (default `#ccc`), `lineWidth = 1.0`. Minor lines: `strokeStyle = minorColor` (default `#eee`), `lineWidth = 0.5`. Lines drawn from edge to edge of the canvas viewport using `moveTo`/`lineTo`. Origin axes rendered last with `lineWidth = 2.0` and `axisColor` (default `#333`).

```typescript
private calculateSpacing(): number {
  const baseSpacing = this.config.baseSpacing / this.state.zoom;
  const logSpacing = Math.log10(baseSpacing);
  const magnitude = Math.pow(10, Math.floor(logSpacing));
  const normalized = baseSpacing / magnitude;
  let factor = 1;
  if (normalized > 5) factor = 5;
  else if (normalized > 2) factor = 2;
  const spacing = factor * magnitude;
  return Math.max(this.config.minSpacing, Math.min(this.config.maxSpacing, spacing));
}
```

_Code Annotations:_

- The 1-2-5 algorithm: take the base spacing divided by zoom, find its order of magnitude via `floor(log10(...))`, then pick the nearest "nice" factor (1, 2, or 5) based on the normalized mantissa.
- Final result is clamped between `minSpacing` and `maxSpacing` to prevent pathological extremes at very high or very low zoom.

### The Architecture Connection

The grid is the foundational visual layer — all vector/matrix/region rendering overlays it. Drawing minor lines first, then major, then axes ensures correct z-ordering: axes are most prominent, major lines intermediate, minor lines subtlest.

### The 'Why'

**World-space iteration, canvas-space drawing:** The loop iterates over integer multiples of `majorStep` in world coordinates, then transforms each to canvas pixels via `worldToCanvas(x, viewport)`. This ensures grid lines align with mathematical coordinates regardless of zoom/pan.

---

## Block 3: Axis Arrows & Coordinate Labels

### The Logic

Axis arrows: `drawArrowhead(ctx, pos, direction, size)` draws a filled triangle at each axis end. Coordinate labels: `drawLabel(ctx, value, position)` renders the numeric value at each major grid line intersection with the axes. Labels use `fillText` with `font = '11px monospace'`, offset 4px from the axis to avoid overlap.

```typescript
render(): void {
  this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  this.ctx.fillStyle = this.config.backgroundColor;
  this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  this.currentSpacing = this.calculateSpacing();
  this.drawGrid();
  if (this.config.showAxes)  this.drawAxes();
  if (this.config.showLabels) this.drawLabels();
}

private drawGrid(): void {
  // ... minor grid lines at currentSpacing * zoom ...
  // ... major grid lines at currentSpacing * zoom * subdivisions ...
  const majorSpacing = spacing * this.config.subdivisions;
  this.ctx.strokeStyle = this.config.color;
  this.ctx.lineWidth = 1.5;
  // ... draw major vertical and horizontal lines ...
}

private drawAxes(): void {
  const originX = centerX + offsetX;
  const originY = centerY + offsetY;
  this.ctx.strokeStyle = this.config.axisColor;
  this.ctx.lineWidth = 2;
  // X-axis and Y-axis through computed origin
  this.drawArrowHead(width - 5, originY, 0);
  this.drawArrowHead(originX, 5, Math.PI);
}

private drawLabels(): void {
  // ... fillText at majorSpacing intervals along each axis ...
  const value = ((x - centerX - offsetX) / zoom).toFixed(1);
  this.ctx.fillText(value, x, originY + 5);
}
```

_Code Annotations:_

- `render` orchestrates the draw order: background fill, then grid (minor + major), then axes, then labels — ensuring correct z-ordering.
- `drawGrid` draws minor lines first (thinner, lighter color), then major lines (thicker, darker) at `subdivisions`-multiple spacing.
- `drawAxes` computes the screen-space origin position and draws full-width/height axis lines with filled arrowhead triangles at the positive ends.
- `drawLabels` converts canvas-pixel positions back to world coordinates for the numeric label text, offset 5px from the axis.

### The 'Why'

**Labels at axis intersections only:** Labeling every grid intersection would produce clutter. By restricting labels to where grid lines cross the x/y axes, the display shows just the coordinate scale without overwhelming the visual field.

---

## Key Functions & Methods

| Method                               | Description                           |
| ------------------------------------ | ------------------------------------- |
| `computeStep(rawSpacing)`            | 1-2-5 grid spacing calculation        |
| `renderGrid(ctx, viewport)`          | Draw full grid (minor + major + axes) |
| `drawArrowhead(ctx, pos, dir, size)` | Axis endpoint arrow                   |
| `drawLabel(ctx, value, position)`    | Coordinate number label               |

## System Dependencies

- Canvas 2D API
- `Viewport` type from `../../types`
- `niceStep` algorithm (shared logic)

## ⚠️ Edge Cases & Stability Concerns

- **Extreme zoom out:** When zoom makes grid spacing exceed the canvas width, no grid lines appear (all positions outside visible range). The canvas appears blank — no "minimum density" fallback.
- **Negative zoom:** `viewport.zoom` assumed positive; a negative value inverts the y-axis transform, producing a mirrored grid.
- **Label overlap at origin:** The `(0, 0)` label renders at the axis intersection; at high zoom it may overlap adjacent labels. No collision detection is applied.
