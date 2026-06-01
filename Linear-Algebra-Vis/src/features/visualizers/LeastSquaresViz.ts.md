---
aliases:
  - LeastSquaresViz.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - least-squares
  - regression
  - canvas-2d
type: file
related:
  - '[[least-squares.ts]]'
  - '[[ProjectionSnapper.ts]]'
tests: []
tested_by: []
---

# 📊 Least Squares — Regression Visualizer

**Path:** `src/features/visualizers/LeastSquaresViz.ts`
**Role:** Visualizes least-squares linear regression with fitted line, data points, residual lines, and R² display.

---

## Block 1: Data Management & Fit Computation

### The Logic

`LeastSquaresViz` manages a `Vec2[]` point array with `addPoint`, `addPoints`, `removePoint`, `clearPoints`. `getResult()` delegates to `fitLine()` from `../../lib/math/least-squares` when $\ge 2$ points exist, returning `{ slope, intercept, r2, residuals, hasFit }`. `cachedFit` is nulled on every point mutation for lazy recomputation.

```typescript
addPoint(x: number, y: number): void {
  this.points.push({ x, y });
  this.cachedFit = null;
}

// ...

addPoints(points: Vec2[]): void {
  this.points.push(...points);
  this.cachedFit = null;
}

removePoint(index: number): void {
  if (index >= 0 && index < this.points.length) {
    this.points.splice(index, 1);
    this.cachedFit = null;
  }
}

// ...

getResult(): RegressionResult {
  let fit: LinearFitResult | null = null;
  let slope = 0, intercept = 0, r2 = 0;
  let residuals: number[] = [];

  if (this.points.length >= 2) {
    try {
      fit = fitLine(this.points.map((p) => [p.x, p.y] as [number, number]));
      slope = fit.slope;
      intercept = fit.intercept;
      r2 = fit.r2;
      residuals = fit.residuals;
    } catch (e) {
      // Not enough points or singular
    }
  }
  return { points: this.points, fit, slope, intercept, r2, residuals,
           hasFit: this.points.length >= 2 };
}
```

_Code Annotations:_

- Every mutation method nulls `cachedFit` so the next `getResult()` call re-runs `fitLine` lazily.
- The `try/catch` around `fitLine()` silently absorbs singular-data exceptions, returning a zeroed result instead of propagating.

### The Math Connection

Least-squares regression minimizes the sum of squared residuals $\min_{m,b} \sum_i (y_i - (mx_i + b))^2$. The solution satisfies the normal equations $A^T A \vec{x} = A^T \vec{b}$. $R^2 = 1 - \frac{SS_{res}}{SS_{tot}}$ measures goodness of fit.

### The 'Why'

**Cache invalidation on mutation:** `cachedFit = null` on every add/remove ensures the fit is recomputed only when `getResult()` is called (lazy evaluation). This avoids redundant matrix solves during batch point additions.

---

## Block 2: Rendering Pipeline

### The Logic

Render order: `clear → grid → regression line (behind points) → residual dashed lines → data points → info panel`. Residuals use `setLineDash([3, 3])` and connect each point vertically to the fitted line $y = mx + b$. Info panel shows equation and $R^2$.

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
  const result = this.getResult();

  // Draw regression line first (behind points)
  if (this.config.showLine && result.hasFit) {
    this.drawRegressionLine(centerX, centerY, scale, result);
  }
  if (this.config.showResiduals && result.hasFit) {
    this.drawResiduals(centerX, centerY, scale, result);
  }
  if (this.config.showPoints) {
    this.drawPoints(centerX, centerY, scale);
  }
  // ...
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
  // ... horizontal lines + axes follow same pattern
}

// ...

private drawPoints(centerX: number, centerY: number, scale: number): void {
  for (const point of this.points) {
    const x = centerX + point.x * scale;
    const y = centerY - point.y * scale;
    this.ctx.beginPath();
    this.ctx.arc(x, y, this.config.pointSize, 0, Math.PI * 2);
    this.ctx.fillStyle = this.config.pointColor;
    this.ctx.fill();
    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }
}
```

_Code Annotations:_

- The regression line is drawn before points so data markers overlay the line.
- `drawPoints` gives each dot a white border (`strokeStyle = '#fff'`) for contrast against both the grid and the regression line.
- Grid lines are spaced at `scale / 4` sub-intervals for a finer reference mesh.

### The Math Connection

Each residual is the vertical distance $r_i = y_i - (mx_i + b)$. Drawing these dashed lines makes the "least squares" objective visually explicit — the algorithm minimizes the sum of squares of these vertical segments.

### The 'Why'

**Line drawn behind points:** The regression line renders first so data points overlay it, preventing the line from obscuring point markers.

---

## Block 3: Regression Line & Residuals

### The Logic

The regression line spans $x \in [-3, 3]$ in world coordinates, mapped to canvas via `centerX + x * scale`. Residuals are vertical dashes from each data point $(x, y)$ down/up to the line value $(x, mx+b)$.

```typescript
private drawRegressionLine(
  centerX: number, centerY: number, scale: number, result: RegressionResult
): void {
  const { slope, intercept } = result;
  const xMin = -3, xMax = 3;
  const yMin = slope * xMin + intercept;
  const yMax = slope * xMax + intercept;

  const x1 = centerX + xMin * scale;
  const y1 = centerY - yMin * scale;  // Note: canvas y is inverted
  const x2 = centerX + xMax * scale;
  const y2 = centerY - yMax * scale;

  this.ctx.beginPath();
  this.ctx.moveTo(x1, y1);
  this.ctx.lineTo(x2, y2);
  this.ctx.strokeStyle = this.config.lineColor;
  this.ctx.lineWidth = 3;
  this.ctx.stroke();
}

// ...

private drawResiduals(
  centerX: number, centerY: number, scale: number, result: RegressionResult
): void {
  const { slope, intercept } = result;
  this.ctx.strokeStyle = this.config.residualColor;
  this.ctx.lineWidth = 1;
  this.ctx.setLineDash([3, 3]);

  for (const point of this.points) {
    const lineY = slope * point.x + intercept;
    const x = centerX + point.x * scale;
    const yPoint = centerY - point.y * scale;
    const yLine = centerY - lineY * scale;

    this.ctx.beginPath();
    this.ctx.moveTo(x, yPoint);
    this.ctx.lineTo(x, yLine);
    this.ctx.stroke();
  }
  this.ctx.setLineDash([]);
}

// ...

private drawInfo(width: number, height: number, result: RegressionResult): void {
  const lines: string[] = [];
  if (this.config.showEquation && result.hasFit) {
    const sign = result.intercept >= 0 ? '+' : '-';
    lines.push(`y = ${result.slope.toFixed(3)}x ${sign} ${Math.abs(result.intercept).toFixed(3)}`);
  } else if (!result.hasFit && this.points.length > 0) {
    lines.push('Need ≥2 points for fit');
  }
  if (this.config.showR2 && result.hasFit) {
    lines.push(`R² = ${result.r2.toFixed(4)}`);
  }
  // ... render lines at bottom-left
}
```

_Code Annotations:_

- `centerY - yMin * scale`: the minus sign inverts canvas y so positive mathematical y is upward.
- `setLineDash([3, 3])` / `setLineDash([])` bracket the residual-drawing loop, restoring solid strokes afterward.
- `drawInfo` builds the equation string with proper sign handling for the intercept.

---

## Key Functions & Methods

| Method                                 | Description                                             |
| -------------------------------------- | ------------------------------------------------------- |
| `addPoint(x, y)` / `addPoints(points)` | Add data points                                         |
| `removePoint(index)` / `clearPoints()` | Manage point collection                                 |
| `getResult()`                          | Get regression result (slope, intercept, R², residuals) |
| `render()`                             | Draw full regression visualization                      |

## System Dependencies

- `Vec2` type from `../../lib/math/types`
- `fitLine`, `LinearFitResult` from `../../lib/math/least-squares`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Fewer than 2 points:** `getResult()` returns `hasFit: false`; info panel shows "Need ≥2 points for fit".
- **Singular fit:** `fitLine()` throw is caught silently; returns zeroed result.
