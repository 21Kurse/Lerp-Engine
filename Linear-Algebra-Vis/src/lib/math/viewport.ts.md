---
aliases: ['viewport.ts']
tags: [blueprint, math, rendering, coordinate-mapping]
type: file
related: ['[[vector2d.ts]]', '[[matrix2x2.ts]]']
tests: []
tested_by: []
---

# 📐 Viewport Transformation Engine

**Path:** `src/lib/math/viewport.ts`  
**Role:** Canvas-to-World coordinate projection mapping.  
**🧠 Core Mathematical Logic:** Handles affine transformations mapping an unbounded continuous Cartesian $2D$ geometric space (world coordinates) into a bounded, discrete raster space (Canvas pixels). Features inverted Y-axis algebra and scale-invariant transformation centering.

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is $2D$ affine transformations (scaling + translation).

1. **World to Canvas (Projection):**
   $$C_x = O_x + W_x \cdot S$$
   $$C_y = O_y - W_y \cdot S \quad (\text{Note the negative scale to invert Y-axis})$$
2. **Canvas to World (Inverse Projection):**
   $$W_x = \frac{C_x - O_x}{S}$$
   $$W_y = -\frac{C_y - O_y}{S}$$
3. **Zoom-Invariant Affine Shift:**
   $$O'_x = C_x - W_x \cdot S'$$
   $$O'_y = C_y + W_y \cdot S'$$

---

## Block 1: Bidirectional Coordinate Projection

### The Logic

```typescript
export function worldToCanvas(point: { x: number; y: number }, vp: Viewport) {
  return {
    x: vp.originX + point.x * vp.scale,
    y: vp.originY - point.y * vp.scale,
  };
}

export function canvasToWorld(point: { x: number; y: number }, vp: Viewport) {
  return {
    x: (point.x - vp.originX) / vp.scale,
    y: -(point.y - vp.originY) / vp.scale,
  };
}
```

_Code Annotations:_ Direct application of linear scale translation. The $Y$ coordinate logic flips signs intentionally between standard algebra and DOM pixels.

### The Math Connection

This performs an active change of basis. Standard mathematical world space dictates $Y$ goes _up_ (positive). HTML Canvas pixel space dictates $Y$ goes _down_ (positive). The negative scalar injection corrects this chiral inversion seamlessly.

### The 'Why'

**Decoupling Rendering from Logic:** The core math engine and vectors should never "know" they are being rendered on a screen. By forcing all DOM elements to pass through this mathematical choke-point, the entire linear algebra suite can operate in pure, resolution-independent Cartesian coordinates.

---

## Block 2: Invariant Mouse-Centric Zooming

### The Logic

```typescript
export function zoomToward(vp: Viewport, factor: number, cx: number, cy: number): Viewport {
  const world = canvasToWorld({ x: cx, y: cy }, vp);
  let newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, vp.scale * factor));
  return {
    originX: cx - world.x * newScale,
    originY: cy + world.y * newScale,
    scale: newScale,
  };
}
```

_Code Annotations:_ `cx` and `cy` represent the exact canvas pixel the user's cursor is currently over. `world` locks in what mathematical coordinate that pixel corresponds to.

### The Math Connection

When zooming, if you simply scale up $S$, the entire grid expands outward from the mathematical origin $(0,0)$. This causes whatever the user was looking at to violently fly off-screen. By re-solving the `worldToCanvas` equation for the _Origin_ ($O_x, O_y$) using the new scale and locking the mouse coordinates ($C_x, W_x$), the engine translates the screen exactly enough to keep the spatial target pinned under the cursor.

### The 'Why'

**Premium UX and Sub-pixel Tracking:** This specific algebraic formulation guarantees that scrolling the mouse wheel feels physically anchored to the geometry. Bounding `newScale` against hard constants `MIN_SCALE` and `MAX_SCALE` prevents the math from exploding into floating-point failure or shrinking the universe out of existence.

---

## Block 3: Initialization & Reset

### The Logic

```typescript
export const MIN_SCALE = 1;
export const MAX_SCALE = 5000;
const DEFAULT_SCALE = 60; // pixels per world unit

export function createViewport(w: number, h: number): Viewport {
  // Center the origin in the canvas
  return { originX: w / 2, originY: h / 2, scale: DEFAULT_SCALE };
}

export function resetViewport(w: number, h: number): Viewport {
  return createViewport(w, h);
}
```

_Code Annotations:_ Sets up the viewport with the origin perfectly centered using the width and height. Handles predefined boundary constants for scaling limits.

### The Math Connection

This establishes the default Cartesian plane state $(O_x, O_y) = (W/2, H/2)$ with a $60$ pixel per unit scaling interval. The `resetViewport` serves as an alias to rebuild this exact matrix transformation state.

### The 'Why'

**Predictable Defaults:** Initializing the origin exactly in the middle of the screen (instead of top-left `(0,0)`) maps perfectly to the intuitive expectation of a 2D math graph, immediately orienting the user upon loading the visualizer. Constants limit potential scaling artifacts downstream.

---

## ⚠️ Edge Cases & Stability Concerns

- **Extreme Scaling Resolution Loss:** If the scale factor exceeds `MAX_SCALE` thresholds (or is unbound), rendering continuous geometry lines (like vectors) will eventually break down as coordinates exceed the maximum WebGL or Canvas2D drawing boundaries, causing rendering culling dropouts.
- **Div-by-Zero Protection:** Since `MIN_SCALE = 1`, `vp.scale` is strictly guaranteed to never hit $0$. This prevents `canvasToWorld` from throwing an implicit `NaN` division-by-zero error.
