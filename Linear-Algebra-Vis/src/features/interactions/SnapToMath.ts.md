---
aliases:
  - SnapToMath.ts
tags:
  - blueprint
  - feature
  - linear-algebra
  - interaction
  - snapping
  - magnetic
  - axes
  - grid
type: file
related:
  - '[[MultiSelect.ts]]'
  - '[[AdaptiveGrid.ts]]'
tests: []
tested_by: []
---

# 🧲 Snap To Math — Magnetic Position Snapping

**Path:** `src/features/interactions/SnapToMath.ts`
**Role:** Provides magnetic snapping for dragged vectors/points to mathematically significant positions: axes, origin, grid lines, and existing vector endpoints.

---

## Block 1: Snap Target Detection

### The Logic

`findSnapTargets(x, y, vectors?, matrices?)` evaluates all enabled snap sources in order:

1. **Origin:** distance $\sqrt{x^2 + y^2} < \text{threshold}$
2. **X-axis:** $|y| < \text{threshold}$ → snap to ${(x, 0)}$
3. **Y-axis:** $|x| < \text{threshold}$ → snap to ${(0, y)}$
4. **Grid lines:** `round(x / interval) × interval` or `round(y / interval) × interval` if within threshold
5. **Vectors/Matrices:** Euclidean distance to each item's position

All targets within `snapThreshold` (default 15px) are collected, sorted by `distance` ascending. `snap(x, y, ...)` returns the closest target, or the original position if no targets are within range.

```typescript
findSnapTargets(
  x: number, y: number,
  vectors?: Array<{ id: string; x: number; y: number }>,
  matrices?: Array<{ id: string; x: number; y: number }>
): SnapTarget[] {
  const targets: SnapTarget[] = [];
  const threshold = this.config.snapThreshold;

  // Snap to origin
  if (this.config.snapToOrigin) {
    const distToOrigin = Math.sqrt(x * x + y * y);
    if (distToOrigin < threshold) {
      targets.push({ type: 'origin', x: 0, y: 0, label: 'Origin', distance: distToOrigin });
    }
  }

  // Snap to axes
  if (this.config.snapToAxes) {
    if (Math.abs(y) < threshold) {
      targets.push({ type: 'axis-x', x, y: 0, label: 'X-axis', distance: Math.abs(y) });
    }
    if (Math.abs(x) < threshold) {
      targets.push({ type: 'axis-y', x: 0, y, label: 'Y-axis', distance: Math.abs(x) });
    }
  }

  // Snap to grid lines
  if (this.config.snapToGrid) {
    const interval = this.config.gridSnapInterval;
    const snapX = Math.round(x / interval) * interval;
    const snapY = Math.round(y / interval) * interval;
    if (Math.abs(x - snapX) < threshold && Math.abs(x - snapX) > 0.001) {
      targets.push({ type: 'grid', x: snapX, y, label: `Grid X=${snapX}`, distance: Math.abs(x - snapX) });
    }
    // ... same for snapY
  }

  // Snap to vectors / matrices (distance check per item)
  // ... omitted for brevity

  return targets.sort((a, b) => a.distance - b.distance);
}

snap(x: number, y: number, vectors?, matrices?): SnapResult {
  if (!this.config.enabled) {
    return { originalX: x, originalY: y, snappedX: x, snappedY: y, target: null, snapped: false };
  }

  const targets = this.findSnapTargets(x, y, vectors, matrices);
  if (targets.length > 0) {
    const closest = targets[0];
    const result = { originalX: x, originalY: y, snappedX: closest.x, snappedY: closest.y, target: closest, snapped: true };
    if (this.config.showVisualFeedback) { this.showFeedback(closest.x, closest.y); }
    if (this.onSnap) { this.onSnap(result); }
    return result;
  }

  this.hideFeedback();
  const result = { originalX: x, originalY: y, snappedX: x, snappedY: y, target: null, snapped: false };
  if (this.onSnap) { this.onSnap(result); }
  return result;
}
```

_Code Annotations:_

- Grid snap uses the Voronoi formula `round(x / interval) * interval` — each point maps to its nearest grid multiple.
- The `0.001` epsilon in the grid check prevents snapping when already exactly on a grid line (would produce a distance ≈ 0 and dominate results pointlessly).
- Results are distance-sorted so `targets[0]` is always the closest snap — no fixed priority order needed.

### The Math Connection

Grid snapping uses the rounding formula $x_{snap} = \text{round}(x / \Delta) \cdot \Delta$ where $\Delta$ is `gridSnapInterval`. This partitions the real line into intervals $[n\Delta - \frac{\Delta}{2}, n\Delta + \frac{\Delta}{2})$ and maps every point to its nearest grid multiple — the Voronoi partition of the 1D grid.

### The 'Why'

**Distance-sorted priority:** Unlike a fixed priority order (e.g., "axes always win over grid"), sorting by distance means the closest target always wins. This produces the most intuitive result: if you're 2px from a grid line and 14px from an axis, the grid line wins — it's the closer mathematical object.

---

## Block 2: Visual Feedback

### The Logic

When snapping occurs, a circular DOM element (default 8px, `#3b82f6` blue) appears at the snap point with `borderRadius: 50%` and `transform: translate(-50%, -50%)` for centering. `showFeedback(x, y)` positions it; `hideFeedback()` hides it. The element has `pointerEvents: none` so it doesn't intercept mouse events.

```typescript
private initVisualFeedback(): void {
  if (!this.container || !this.config.showVisualFeedback) return;

  this.feedbackElement = document.createElement('div');
  this.feedbackElement.style.position = 'absolute';
  this.feedbackElement.style.pointerEvents = 'none';
  this.feedbackElement.style.zIndex = '1000';
  this.feedbackElement.style.display = 'none';
  this.feedbackElement.style.borderRadius = '50%';
  this.feedbackElement.style.backgroundColor = this.config.visualFeedbackColor;
  this.feedbackElement.style.width = `${this.config.visualFeedbackSize}px`;
  this.feedbackElement.style.height = `${this.config.visualFeedbackSize}px`;
  this.feedbackElement.style.transform = 'translate(-50%, -50%)';

  this.container?.appendChild(this.feedbackElement);
}

private showFeedback(x: number, y: number): void {
  if (!this.feedbackElement || !this.config.showVisualFeedback) return;

  this.feedbackElement.style.display = 'block';
  this.feedbackElement.style.left = `${x}px`;
  this.feedbackElement.style.top = `${y}px`;
}

private hideFeedback(): void {
  if (!this.feedbackElement) return;
  this.feedbackElement.style.display = 'none';
}
```

_Code Annotations:_

- `translate(-50%, -50%)` centers the dot on the snap point anchor — without it, the top-left corner of the 8px square would sit at the snap coordinate instead of the center.
- `pointerEvents: 'none'` ensures the feedback dot doesn't capture mouse events that would interfere with the ongoing drag.
- `showFeedback` / `hideFeedback` toggle `display` only (no removal/re-creation) — lightweight for high-frequency drag events.

### The Architecture Connection

Visual feedback uses the same overlay pattern as `MultiSelect`'s selection box — a positioned DOM element above the canvas. The circular indicator signals "you will snap here if you release" — common in CAD/vector-graphics software (Figma, Illustrator).

### The 'Why'

**DOM over canvas for feedback:** Drawing the snap indicator on canvas would require rerendering the entire scene. A DOM overlay updates independently of the render loop — cheaper and avoids visual artifacts.

---

## Block 3: Configuration & Specialized Snaps

### The Logic

`snapToGrid(x, y)` bypasses all other targets and snaps directly to the nearest grid intersection. `snapToOrigin(x, y)` always returns $(0, 0)$. `setGridParams(originX, originY, scale)` configures the coordinate mapping between screen and world space. Config options: `enabled`, `snapToAxes`, `snapToOrigin`, `snapToGrid`, `snapToVectors`, `snapThreshold`, `gridSnapInterval`, `showVisualFeedback`.

```typescript
snapToGrid(x: number, y: number): SnapResult {
  const interval = this.config.gridSnapInterval;
  const snapX = Math.round(x / interval) * interval;
  const snapY = Math.round(y / interval) * interval;

  const result: SnapResult = {
    originalX: x, originalY: y,
    snappedX: snapX, snappedY: snapY,
    target: { type: 'grid', x: snapX, y: snapY, label: `Grid (${snapX}, ${snapY})`,
              distance: Math.abs(x - snapX) + Math.abs(y - snapY) },
    snapped: true,
  };
  if (this.onSnap) { this.onSnap(result); }
  return result;
}

snapToOrigin(x: number, y: number): SnapResult {
  const result: SnapResult = {
    originalX: x, originalY: y,
    snappedX: 0, snappedY: 0,
    target: { type: 'origin', x: 0, y: 0, label: 'Origin',
              distance: Math.sqrt(x * x + y * y) },
    snapped: true,
  };
  if (this.onSnap) { this.onSnap(result); }
  return result;
}

setGridParams(originX: number, originY: number, scale: number): void {
  this.gridOriginX = originX;
  this.gridOriginY = originY;
  this.gridScale = scale;
}
```

_Code Annotations:_

- `snapToGrid` snaps both X and Y to grid intersections simultaneously, unlike the general `snap()` which considers each axis independently (snap to X grid line OR Y grid line).
- `snapToGrid` uses Manhattan distance (`abs(x-snapX) + abs(y-snapY)`) for the snap target's distance field rather than Euclidean — adequate for prioritization since it's only compared against other grid results.
- `snapToOrigin` always returns (0,0) regardless of distance or threshold — it's a force-snap used for "double-click to reset" interactions.

### The 'Why'

**Specialized snap functions:** `snapToGrid` is useful for "hold Shift to constrain to grid" — ignoring axis/origin snaps when the user explicitly wants grid alignment. `snapToOrigin` supports "double-click to reset to origin" interactions.

---

## Key Functions & Methods

| Method                                   | Description                       |
| ---------------------------------------- | --------------------------------- |
| `snap(x, y, vectors?, matrices?)`        | Full snap to nearest target       |
| `snapToGrid(x, y)`                       | Grid-only snap                    |
| `snapToOrigin(x, y)`                     | Force snap to origin              |
| `findSnapTargets(x, y, ...)`             | List all targets within threshold |
| `setGridParams(originX, originY, scale)` | Configure coordinate mapping      |
| `setEnabled(bool)` / `toggleEnabled()`   | Toggle snapping                   |
| `getConfig()` / `setConfig(partial)`     | Configuration access              |

## System Dependencies

- DOM API: `document.createElement`, `HTMLElement.appendChild`
- `Vec2`, `Vec3` from `../../lib/math/types`

## ⚠️ Edge Cases & Stability Concerns

- **Multiple equidistant targets:** If the cursor is exactly between two snap targets at the same distance, the sort is stable (JavaScript sort is guaranteed stable) but the tie-breaker is insertion order, not a defined priority. This is usually fine — exact equidistance is extremely rare.
- **Grid snap with `interval < 1`:** `gridSnapInterval = 0.5` produces snaps at half-integer values. The threshold (15px) may encompass multiple grid lines, causing the nearest one to flicker during drag.
- **`snapToVectors` also matches matrices:** The config field `snapToVectors` controls both vector and matrix snapping (the code checks `this.config.snapToVectors` for matrices too). This is a naming inconsistency — `snapToEntities` would be more accurate.
