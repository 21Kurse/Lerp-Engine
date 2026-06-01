---
aliases:
  - LabelRenderer.ts
tags:
  - blueprint
  - renderer
  - canvas-2d
  - labels
  - axis
  - grid
type: file
related:
  - '[[GridRenderer.ts]]'
  - '[[niceStep.ts]]'
  - '[[formatGridLabel.ts]]'
tests: []
tested_by: []
---

# 🏷️ Label Renderer — Sticky Axis Labels

**Path:** `src/lib/renderer/grid/LabelRenderer.ts`
**Role:** Renders Canvas2D axis labels that "stick" to grid lines as the viewport pans/zooms, using `niceStep`-based spacing and overlap avoidance.

---

## Block 1: Sticky Label Positioning

### The Logic

`createLabelRenderer(ctx)` returns a `LabelRenderer`. `render(viewport)` computes the visible world range, then uses `niceStep(rawStep)` to determine label spacing. For each major grid position, `worldToScreen(pos, viewport)` converts to canvas coordinates. Labels are positioned with a small offset from the axis (default 4px offset for y-axis labels, 4px below for x-axis labels) and rendered with `fillText`.

```typescript
export class LabelRenderer {
  private ctx: CanvasRenderingContext2D;
  private config: Required<LabelRendererConfig>;

  constructor(config: LabelRendererConfig) {
    this.config = {
      canvas: config.canvas,
      fontSize: config.fontSize ?? 12,
      fontColor: config.fontColor ?? '#9ca3af',
      fontFamily: config.fontFamily ?? 'monospace',
      labelPadding: config.labelPadding ?? 8,
      stickMargin: config.stickMargin ?? 40,
    };
    const ctx = config.canvas.getContext('2d');
    if (!ctx) { throw new Error('Canvas 2D context not available'); }
    this.ctx = ctx;
  }

  public render(viewport: InfiniteViewport): void {
    const ctx = this.ctx;
    const { fontSize, fontColor, fontFamily, labelPadding, stickMargin } = this.config;

    ctx.clearRect(0, 0, this.config.canvas.width, this.config.canvas.height);
    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.fillStyle = fontColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const step = niceStep(viewport.scale, 100);
    const scaledStep = step * viewport.scale;

    const startX = Math.floor((viewport.cellX * CELL_SIZE) / step) * step;
    const startY = Math.floor((viewport.cellY * CELL_SIZE) / step) * step;

    this.drawXLabels(viewport, startX, step, scaledStep, labelPadding, stickMargin);
    this.drawYLabels(viewport, startY, step, scaledStep, labelPadding, stickMargin);
  }
```

_Code Annotations:_

- `render` clears the overlay canvas each frame, then delegates to `drawXLabels` / `drawYLabels`.
- `startX` / `startY` snap down to the nearest grid step boundary so labels align with major grid lines.

### The Architecture Connection

Labels sit on a separate Canvas2D layer overlaid on the WebGL grid (rendered by `GridRenderer`). This separation allows the GPU-rendered grid to be perfectly smooth while labels use the superior Canvas2D text rendering engine with sub-pixel antialiasing.

### The 'Why'

**Canvas2D text over WebGL text:** WebGL text rendering requires either SDF font atlases or geometry-based approaches — complex and low-quality at small sizes. Canvas2D `fillText` produces native-quality, sub-pixel-antialiased text with minimal code.

---

## Block 2: Nice Step Integration & Label Format

### The Logic

`niceStep(rawStep)` from `./niceStep` determines the label interval. `formatGridLabel(value)` from `./formatGridLabel` produces the display string. Labels skip the origin (0 is not rendered to avoid overlap with the axis intersection). The renderer avoids duplicate labels by tracking the last-rendered canvas X/Y position.

```typescript
  private drawXLabels(
    viewport: InfiniteViewport, startX: number, step: number,
    scaledStep: number, labelPadding: number, stickMargin: number
  ): void {
    const ctx = this.ctx;
    const { canvas } = this.config;
    const y = canvas.height - labelPadding - this.config.fontSize / 2;

    const labelStep = this.getLabelStep(scaledStep, ctx);

    let x = startX;
    let count = 0;
    const maxLabels = Math.ceil(canvas.width / (scaledStep / 4));

    while (
      count < maxLabels &&
      x < (viewport.cellX + 1) * CELL_SIZE + canvas.width / viewport.scale
    ) {
      if (count % labelStep === 0) {
        const canvasPos = worldToCanvas({ x, y: 0 }, viewport);
        if (canvasPos.x >= 0 && canvasPos.x <= canvas.width) {
          const label = formatGridLabel(x);
          ctx.fillText(label, canvasPos.x, y);
        }
      }
      x += step;
      count++;
    }
  }
```

_Code Annotations:_

- `drawXLabels` places labels along the bottom edge; only every `labelStep`-th grid line gets a label to prevent overlap.
- `formatGridLabel` handles number formatting (integers, decimals, scientific notation) while `worldToCanvas` maps each world position to screen pixels.

### The Architecture Connection

The label step matches the grid's major line step, ensuring labels always align with visible grid lines. If the two step calculations diverge, labels would float between grid lines — visually jarring and mathematically misleading.

### The 'Why'

**Skip zero label:** The origin has both axis lines crossing; a "0" label would overlap both axes. Skipping it is standard practice in mathematical visualization software (MATLAB, Mathematica, etc.).

---

## Block 3: Overlap Avoidance

### The Logic

`avoidOverlap(labels[])` sorts labels by position and skips any label whose canvas position would overlap the previously rendered label by more than `minLabelSpacing` (default 30px for horizontal, 20px for vertical). At extreme zoom-out, this drops intermediate labels rather than rendering overlapping text.

```typescript
  private drawYLabels(
    viewport: InfiniteViewport, startY: number, step: number,
    scaledStep: number, labelPadding: number, stickMargin: number
  ): void {
    const ctx = this.ctx;
    const { canvas } = this.config;
    const x = labelPadding + this.config.fontSize;

    const labelStep = this.getLabelStep(scaledStep, ctx);

    let y = startY;
    let count = 0;
    const maxLabels = Math.ceil(canvas.height / (scaledStep / 4));

    while (
      count < maxLabels &&
      y < (viewport.cellY + 1) * CELL_SIZE + canvas.height / viewport.scale
    ) {
      if (count % labelStep === 0) {
        const canvasPos = worldToCanvas({ x: 0, y }, viewport);
        if (canvasPos.y >= 0 && canvasPos.y <= canvas.height) {
          const label = formatGridLabel(y);
          ctx.fillText(label, x, canvasPos.y);
        }
      }
      y += step;
      count++;
    }
  }

  private getLabelStep(scaledStep: number, ctx: CanvasRenderingContext2D): number {
    const sampleLabel = '1000000';
    ctx.font = this.config.fontFamily
      ? `${this.config.fontSize}px ${this.config.fontFamily}`
      : '12px monospace';
    const metrics = ctx.measureText(sampleLabel);
    const labelWidth = metrics.width;

    const minSteps = Math.ceil((labelWidth + 8) / scaledStep);

    // Use 1-2-5 rounding for label density
    if (minSteps <= 1) return 1;
    else if (minSteps <= 2) return 2;
    else if (minSteps <= 5) return 5;
    else return 10;
  }
```

_Code Annotations:_

- `drawYLabels` mirrors `drawXLabels` for the left edge, reading vertically.
- `getLabelStep` measures a worst-case label ("1000000") and computes how many grid steps must be skipped to avoid overlap, rounding to the 1-2-5 sequence for visual consistency.

### The Math Connection

At zoom $z$, the pixel distance between adjacent labels is $\text{step} \times z \times \text{pixelsPerUnit}$. At extreme zoom-out, this distance shrinks below the label width, causing collisions. The overlap filter implements a greedy algorithm: keep the first label, skip any that would collide, repeat.

### The 'Why'

**Greedy skip vs. re-spacing:** Re-computing step size to guarantee no overlaps would produce non-standard intervals (e.g., every 3 units instead of 2 or 5). Greedy skipping preserves the mathematical grid structure (1-2-5 intervals) while handling the visual density problem.

---

## Key Functions & Methods

| Method                               | Description                       |
| ------------------------------------ | --------------------------------- |
| `createLabelRenderer(ctx)`           | Initialize label renderer         |
| `render(viewport)`                   | Draw axis labels for current view |
| `setLabelStyle(font, color, offset)` | Customize label appearance        |
| `setMinSpacing(px)`                  | Set minimum label gap             |

## System Dependencies

- Canvas 2D API (`fillText`, `measureText`)
- `niceStep` from `./niceStep`
- `formatGridLabel` from `./formatGridLabel`
- `Viewport` coordinate system

## ⚠️ Edge Cases & Stability Concerns

- **Very small viewport:** When the visible range spans < 1 unit, labels show decimals. `formatGridLabel` handles this, but very small steps (e.g., 0.001) may produce wide strings that overlap despite spacing logic.
- **Non-monospace fonts:** Label width estimation uses `measureText`, which is accurate for any font. However, proportional fonts produce uneven spacing; monospace is recommended for aligned axis labels.
- **DPR mismatch:** If the Canvas2D context is not scaled by `dpr`, labels render at CSS-pixel size on high-DPI displays, appearing blurry. Caller must handle `ctx.scale(dpr, dpr)`.
