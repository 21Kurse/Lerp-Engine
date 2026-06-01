---
aliases:
  - MotionBlurLayer.ts
tags:
  - blueprint
  - canvas
  - effects
  - motion-blur
  - trail
  - animation
type: file
related:
  - '[[FlowFieldLayer.ts]]'
  - '[[PostProcessingLayer.ts]]'
tests: []
tested_by: []
---

# 🌀 Motion Blur Layer — Trail Effect

**Path:** `src/canvas/effects/MotionBlurLayer.ts`
**Role:** Implements a trail/motion-blur effect by storing recent vector positions with timestamps, rendering gradient trails that fade with age.

---

## Block 1: Trail State Management

### The Logic

`MotionBlurLayer` maintains a `Map<string, VectorTrail>` where each key is a vector ID and `VectorTrail = { points: TrailPoint[]; maxLength: number }`. `TrailPoint = { x; y; timestamp }`. `addPoint(id, x, y, timestamp?)` appends to the trail array. When `points.length > maxLength`, the oldest point is shifted off. `clearTrail(id?)` removes a specific or all trails.

```typescript
addTrail(id: string, x: number, y: number, color?: string): void {
  let trail = this.trails.get(id);
  if (!trail) {
    trail = { id, points: [], color: color ?? this.options.color };
    this.trails.set(id, trail);
  }

  const newPoint: TrailPoint = { x, y, age: 1 };
  if (trail.points.length > 0) {
    const last = trail.points[trail.points.length - 1];
    newPoint.vx = x - last.x;
    newPoint.vy = y - last.y;
  }

  trail.points.push(newPoint);
  if (trail.points.length > this.options.maxLength) {
    trail.points.shift();
  }
}

removeTrail(id: string): void {
  this.trails.delete(id);
}

update(): void {
  for (const trail of this.trails.values()) {
    for (let i = trail.points.length - 1; i >= 0; i--) {
      const point = trail.points[i];
      point.age -= this.options.decayRate;
      if (point.age <= this.options.minAlpha) {
        trail.points.splice(i, 1);
      }
    }
  }
  // Remove empty trails
  for (const [id, trail] of this.trails.entries()) {
    if (trail.points.length === 0) this.trails.delete(id);
  }
}
```

_Code Annotations:_

- `addTrail` creates a new trail entry on first sight, computes velocity from the delta to the previous point, and trims via FIFO when the buffer exceeds `maxLength`.
- `removeTrail` simply deletes the Map entry; `update` iterates all trails backwards (splice-safe), decays each point's age by `decayRate`, and removes expired points and empty trails.

### The Architecture Connection

The trail system decouples animation state from the core vector model. Vectors don't know about their trails — the `MotionBlurLayer` observes position changes and accumulates the history externally. This keeps the vector data clean for computation while adding visual polish.

### The 'Why'

**Map indexed by vector ID:** Using the vector's unique ID as key allows independent trail lengths per vector. A slowly-moving vector accumulates closely-spaced points, while a fast one rapidly fills its trail buffer.

---

## Block 2: Age-Based Gradient Rendering

### The Logic

`renderTrails(ctx, currentTime)` iterates each trail, computing `age = currentTime - point.timestamp`. Points with `age > maxAge` (default 500ms) are removed. For each surviving segment between consecutive points, a line is drawn with `strokeStyle` alpha = `1 - (age / maxAge)`. The result is a fading trail: recent positions are opaque, old positions are transparent.

```typescript
render(): void {
  this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  for (const trail of this.trails.values()) {
    if (trail.points.length < 2) continue;
    this.ctx.beginPath();
    for (let i = 0; i < trail.points.length; i++) {
      const point = trail.points[i];
      const nextPoint = trail.points[i + 1] ?? point;
      const alpha = this.options.fadeOut ? Math.max(point.age, this.options.minAlpha) : 1;
      const baseColor = trail.color.replace(/[\d.]+\)$/g, '');
      this.ctx.strokeStyle = baseColor.replace(')', `, ${alpha})`);
      this.ctx.lineWidth = 2 * alpha;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.moveTo(point.x, point.y);
      const midX = (point.x + nextPoint.x) / 2;
      const midY = (point.y + nextPoint.y) / 2;
      this.ctx.lineTo(midX, midY);
    }
    this.ctx.stroke();
  }
}
```

_Code Annotations:_

- Each trail with fewer than 2 points is skipped (not enough to draw a line).
- Alpha is derived from `point.age` (1 = newest, 0 = expired), clamped to `minAlpha` so even old segments remain faintly visible.
- Line width scales with alpha (`2 * alpha`), producing a natural taper effect where the trail thins as it fades.
- Midpoint interpolation between consecutive points smooths the polyline.

### The Math Connection

The alpha decay $\alpha(t) = 1 - \frac{t}{t_{max}}$ is a linear fade. This approximates the exponential decay of real motion blur ($\alpha \approx e^{-\lambda t}$) for small $\frac{t}{t_{max}}$, but is more computationally efficient — no `Math.exp` per point per frame.

### The 'Why'

**Linear over exponential decay:** Linear fade produces a more uniform visual gradient across the trail. Exponential decay would concentrate opacity at the newest point with a long dim tail — making the trail appear shorter than it is. Linear fade uses the full `maxAge` window effectively.

---

## Block 3: Trail Width & Color Matching

### The Logic

`renderTrails` reads the source vector's `color` property and uses it as the base hue for the trail. `trailWidth` (default 2px) is typically 1–2px thinner than the vector arrow's shaft. Line cap is `round` for smooth joins between trail segments.

```typescript
renderGradient(): void {
  this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  for (const trail of this.trails.values()) {
    if (trail.points.length < 2) continue;
    for (let i = 0; i < trail.points.length - 1; i++) {
      const current = trail.points[i];
      const next = trail.points[i + 1];
      const alpha = this.options.fadeOut ? Math.max(current.age, this.options.minAlpha) : 1;

      const gradient = this.ctx.createLinearGradient(current.x, current.y, next.x, next.y);
      const colorStart = trail.color.replace(/[\d.]+\)$/g, '');
      const colorEnd = trail.color.replace(')', `, 0)`);
      gradient.addColorStop(0, colorStart.replace(')', `, ${alpha})`));
      gradient.addColorStop(1, colorEnd);

      this.ctx.beginPath();
      this.ctx.moveTo(current.x, current.y);
      this.ctx.lineTo(next.x, next.y);
      this.ctx.strokeStyle = gradient;
      this.ctx.lineWidth = 2 * alpha;
      this.ctx.lineCap = 'round';
      this.ctx.stroke();
    }
  }
}
```

_Code Annotations:_

- `renderGradient` draws each segment independently with its own `createLinearGradient`, transitioning from the trail color at the current alpha to fully transparent at the next point.
- This per-segment gradient approach produces smoother fade-out than the flat-alpha `render` method, at the cost of more gradient object allocations per frame.
- The color manipulation uses regex replacement on `rgba(...)` strings: stripping the existing alpha, then reinserting the age-derived value.

### The 'Why'

**Thinner trail than vector:** The trail should complement, not compete with, the current vector arrow. A 2px trail behind a 3px arrow keeps the visual hierarchy clear: "this is where the vector was" vs. "this is where it is."

---

## Key Functions & Methods

| Method                           | Description                     |
| -------------------------------- | ------------------------------- |
| `addPoint(id, x, y, timestamp?)` | Record trail point for a vector |
| `clearTrail(id?)`                | Remove trail (specific or all)  |
| `setMaxAge(ms)`                  | Set trail persistence duration  |
| `setTrailWidth(px)`              | Set trail line width            |
| `render(ctx, currentTime)`       | Draw all gradient trails        |

## System Dependencies

- Canvas 2D API
- `Vector2D` type (for color reference)
- `performance.now()` (default timestamp source)

## ⚠️ Edge Cases & Stability Concerns

- **No points added yet:** `renderTrails` with empty Map is a no-op — no visual artifacts.
- **Timestamp gaps:** If `addPoint` is called with irregular timing (e.g., tab was backgrounded), the age calculation may produce large jumps, causing trails to disappear prematurely. Consider clamping `currentTime - lastTimestamp` to detect gaps.
- **High-frequency updates:** Adding points every frame at 60fps with `maxLength = 100` stores 100 x 16ms = 1.6 seconds of trail. Increasing `maxLength` linearly increases memory.
