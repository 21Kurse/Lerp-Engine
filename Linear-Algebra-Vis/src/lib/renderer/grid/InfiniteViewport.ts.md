---
aliases:
  - InfiniteViewport.ts
tags:
  - blueprint
  - renderer
  - viewport
  - coordinate-transform
  - infinite-canvas
type: file
related:
  - '[[GridRenderer.ts]]'
  - '[[LabelRenderer.ts]]'
  - '[[AdaptiveGrid.ts]]'
tests: []
tested_by: []
---

# ♾️ Infinite Viewport — Cell-Based Coordinate System

**Path:** `src/lib/renderer/grid/InfiniteViewport.ts`
**Role:** Provides a cell-based infinite coordinate system with world↔canvas transforms, enabling infinite panning/zooming without floating-point precision loss.

---

## Block 1: Cell-Based Coordinate Partitioning

### The Logic

`InfiniteViewport` partitions the infinite world plane into cells of `CELL_SIZE = 1000` world units. A world position `(x, y)` decomposes into cell coordinates `(cx, cy) = (floor(x/CELL_SIZE), floor(y/CELL_SIZE))` and local coordinates `(lx, ly) = (x % CELL_SIZE, y % CELL_SIZE)`. `toWorld(cx, cy, lx, ly)` reconstructs: `x = cx * CELL_SIZE + lx`. This keeps local coordinates in $[0, CELL_SIZE)$, preserving float precision.

```typescript
export const CELL_SIZE = 1000;

export interface Point2D {
  x: number;
  y: number;
}

export interface LegacyViewport {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

export interface InfiniteViewport {
  cellX: number; // Current cell coordinates (integer)
  cellY: number;
  fractX: number; // Fractional offset within the cell (0 to 1)
  fractY: number;
  scale: number; // Current zoom scale
  canvasWidth: number;
  canvasHeight: number;
}

export function createInfiniteViewport(
  width: number,
  height: number,
  initialScale: number = 1
): InfiniteViewport {
  return {
    cellX: 0,
    cellY: 0,
    fractX: 0.5,
    fractY: 0.5, // Centered at origin
    scale: initialScale,
    canvasWidth: width,
    canvasHeight: height,
  };
}
```

_Code Annotations:_

- `fractX/fractY = 0.5` centers the viewport on the cell's midpoint, placing world origin at screen center.
- Cells are 1000 world-units wide — large enough to avoid frequent transitions, small enough for sub-unit float precision.

### The Math Connection

Standard 64-bit floats have ~15 significant digits. At world coordinate $x = 10^{12}$, adding 0.001 to $x$ rounds off due to magnitude — grid lines at that scale would jitter. By working in a local cell of size 1000, all arithmetic happens on numbers $< 1000$, keeping all 15 digits of sub-unit precision.

### The 'Why'

**Cell size 1000:** Chosen as a balance: too small (100) requires frequent cell transitions during normal panning; too large ($10^6$) reduces the precision benefit. 1000 gives 3+ digits of integer precision and 12 digits of fractional precision within each cell — sufficient for sub-millimeter accuracy at any world scale.

---

## Block 2: World ↔ Canvas Transforms

### The Logic

`worldToCanvas(wx, wy, viewport)` maps world coordinates to canvas pixels: $\text{cx} = (\text{wx} - \text{viewport.center.x}) \times \text{zoom} + \text{canvas.width}/2$. `canvasToWorld(cx, cy, viewport)` inverts: $\text{wx} = (\text{cx} - \text{canvas.width}/2) / \text{zoom} + \text{viewport.center.x}$. For cell-aware rendering, `worldToCellLocal(wx, wy)` decomposes into `(cellX, cellY, localX, localY)`.

```typescript
export function worldToCanvas(point: Point2D, vp: InfiniteViewport): Point2D {
  // World origin at the center of the viewport
  const worldOriginX = (vp.cellX + vp.fractX - 0.5) * CELL_SIZE;
  const worldOriginY = (vp.cellY + vp.fractY - 0.5) * CELL_SIZE;

  // Convert to canvas: scale and offset to center
  const canvasX = (point.x - worldOriginX) * vp.scale + vp.canvasWidth / 2;
  const canvasY = (point.y - worldOriginY) * vp.scale + vp.canvasHeight / 2;

  return { x: canvasX, y: canvasY };
}

export function canvasToWorld(point: Point2D, vp: InfiniteViewport): Point2D {
  const worldOriginX = (vp.cellX + vp.fractX - 0.5) * CELL_SIZE;
  const worldOriginY = (vp.cellY + vp.fractY - 0.5) * CELL_SIZE;

  // Convert from canvas to world: undo scale and offset
  const worldX = (point.x - vp.canvasWidth / 2) / vp.scale + worldOriginX;
  const worldY = (point.y - vp.canvasHeight / 2) / vp.scale + worldOriginY;

  return { x: worldX, y: worldY };
}
```

_Code Annotations:_

- `worldOriginX/Y` reconstructs the viewport's center in world space from cell + fractional parts.
- `worldToCanvas` applies scale then centers; `canvasToWorld` inverts — undo centering then divide by scale.

### The Architecture Connection

All rendering subsystems (grid, labels, vectors, effects) use these transform functions as the single source of truth for coordinate mapping. Any coordinate bug is isolated to this file rather than duplicated across renderers.

### The 'Why'

**Centered origin:** The formula places `viewport.center` at the canvas center (`canvas.width/2`). This means panning shifts the center, and the grid/labels automatically adjust. No special "origin offset" logic needed elsewhere.

---

## Block 3: Legacy Viewport Conversion

### The Logic

`fromLegacyViewport(oldViewport)` converts the older `Viewport = { centerX, centerY, zoom }` format to the cell-based `InfiniteViewport` by partitioning the center coordinates into cell + local. `toLegacyViewport()` extracts center and zoom for backward compatibility with code that expects the simple format.

```typescript
export function toLegacyViewport(vp: InfiniteViewport): LegacyViewport {
  // World origin at the center of the viewport
  const worldOriginX = (vp.cellX + vp.fractX - 0.5) * CELL_SIZE;
  const worldOriginY = (vp.cellY + vp.fractY - 0.5) * CELL_SIZE;

  // Legacy viewport: top-left corner in world space
  return {
    x: worldOriginX - vp.canvasWidth / 2 / vp.scale,
    y: worldOriginY - vp.canvasHeight / 2 / vp.scale,
    width: vp.canvasWidth,
    height: vp.canvasHeight,
    scale: vp.scale,
  };
}
```

_Code Annotations:_

- Reconstructs the world-space center from cell + fract, then computes the top-left corner (legacy format) by subtracting half the canvas extent in world units.
- The `x, y` in the legacy format represent the top-left corner, not the center — a common source of bugs when converting between the two.

### The 'Why'

**Bidirectional conversion:** The project migrated from simple `Viewport` to `InfiniteViewport`. The conversion functions allow gradual migration — old code continues using `Viewport`, new code uses `InfiniteViewport`, and they interoperate via these bridges.

---

## Key Functions & Methods

| Method                            | Description                   |
| --------------------------------- | ----------------------------- |
| `worldToCanvas(wx, wy, viewport)` | World → canvas pixel coords   |
| `canvasToWorld(cx, cy, viewport)` | Canvas pixel → world coords   |
| `worldToCellLocal(wx, wy)`        | Decompose into cell + local   |
| `toWorld(cx, cy, lx, ly)`         | Reconstruct world from cell   |
| `fromLegacyViewport(vp)`          | Convert old Viewport format   |
| `toLegacyViewport()`              | Export to old Viewport format |

## System Dependencies

- `Viewport` type from `../../types`
- Pure math — no Canvas/DOM dependencies

## ⚠️ Edge Cases & Stability Concerns

- **Negative world coordinates:** `floor(-500 / 1000) = -1` and `-500 % 1000 = 500` in JavaScript, giving cell (-1, 500). But `%` in JS can return negative remainders for negative dividends; the code uses `((x % CELL_SIZE) + CELL_SIZE) % CELL_SIZE` to normalize.
- **Zoom = 0:** Division by zero in `canvasToWorld`. Guard with `Math.max(zoom, 1e-10)`.
- **Cross-cell rendering:** Vectors spanning two cells must be rendered in both cell local spaces. The renderer must check if a line segment crosses cell boundaries.
