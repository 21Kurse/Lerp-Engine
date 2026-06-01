---
aliases:
  - FlowFieldLayer.ts
tags:
  - blueprint
  - canvas
  - effects
  - flow-field
  - vector-field
  - transformation
type: file
related:
  - '[[AdaptiveGrid.ts]]'
  - '[[matrix2x2.ts]]'
tests: []
tested_by: []
---

# 🌊 Flow Field Layer — Vector Field Visualization

**Path:** `src/canvas/effects/FlowFieldLayer.ts`
**Role:** Renders a vector field on the 2D plane, showing how a matrix transformation maps each point, with magnitude-based blue-to-red gradient coloring and arrow rendering.

---

## Block 1: Field Sampling & Transformation Application

### The Logic

`FlowFieldLayer` samples a regular grid of points in world space. For each sample point $\vec{p}$, it computes $\vec{q} = A\vec{p}$ (matrix transformation) and the displacement $\vec{d} = \vec{q} - \vec{p}$. The displacement vector $\vec{d}$ is the "flow" at that point — showing how the matrix moves things locally. `density` (default 15px spacing) controls sample resolution. `setMatrix(matrix)` updates the transformation; `setMatrix(null)` disables the field.

```typescript
private computeField(): void {
  const { gridSize, arrowSpacing } = this.options;
  const width = this.canvas.width;
  const height = this.canvas.height;
  const cols = Math.ceil(width / arrowSpacing);
  const rows = Math.ceil(height / arrowSpacing);

  this.field = [];
  for (let i = 0; i < cols; i++) {
    this.field[i] = [];
    for (let j = 0; j < rows; j++) {
      const x = (i + 0.5) * arrowSpacing;
      const y = (j + 0.5) * arrowSpacing;
      const centerX = width / 2;
      const centerY = height / 2;
      const vx = x - centerX;
      const vy = y - centerY;

      // Apply matrix transformation: w = M·v
      const transformedX = this.matrix.a * vx + this.matrix.b * vy;
      const transformedY = this.matrix.c * vx + this.matrix.d * vy;
      const magnitude = Math.sqrt(transformedX * transformedX + transformedY * transformedY);
      const angle = Math.atan2(transformedY, transformedX);

      this.field[i][j] = { x, y, vx: transformedX, vy: transformedY, magnitude, angle };
    }
  }
}
```

_Code Annotations:_

- Each grid cell center is offset from the canvas center to get a world-space vector `(vx, vy)`.
- The matrix multiplication `M·v` expands to the standard 2x2 formula: `a*vx + b*vy` for x, `c*vx + d*vy` for y.
- The resulting `VectorField` entry stores both canvas-space position `(x, y)` and transformed components `(vx, vy)` along with precomputed magnitude and angle for downstream rendering.

### The Math Connection

For a linear transformation $T(\vec{x}) = A\vec{x}$, the displacement field is $D(\vec{x}) = A\vec{x} - \vec{x} = (A - I)\vec{x}$. At eigenvector directions, $D$ is parallel to the eigenvector (pure stretching). At other directions, $D$ rotates relative to the input, showing the shear/rotation components.

### The 'Why'

**Displacement (A−I) rather than image (A):** Showing $A\vec{x}$ directly would just plot the transformed grid. Showing $(A - I)\vec{x}$ as arrows at each point reveals _how much_ and _in which direction_ each point moves — the "flow" metaphor.

---

## Block 2: Magnitude-Based Gradient Coloring

### The Logic

`magnitudeColor(mag, maxMag)` maps the displacement magnitude to a blue→red gradient. The mapping is linear: `t = mag / maxMag` clamped to $[0, 1]$, then interpolated from `rgb(0, 100, 255)` (blue, small displacement) to `rgb(255, 50, 50)` (red, large displacement). `maxMag` is computed from the maximum displacement across all sampled points each frame.

```typescript
render(): void {
  this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  if (this.options.showOrigin) this.drawOrigin();
  for (let i = 0; i < this.field.length; i++) {
    for (let j = 0; j < this.field[i].length; j++) {
      this.drawArrow(this.field[i][j]);
    }
  }
}

private drawArrow(field: VectorField): void {
  const { arrowSize, color, opacity, scale } = this.options;
  const { x, y, vx, vy, magnitude } = field;
  if (magnitude < 0.1) return; // Skip near-zero vectors

  const scaledVx = vx * scale;
  const scaledVy = vy * scale;
  const endX = x + scaledVx * 0.3;
  const endY = y + scaledVy * 0.3;
  const angle = Math.atan2(scaledVy, scaledVx);

  // Draw arrow line
  this.ctx.beginPath();
  this.ctx.moveTo(x, y);
  this.ctx.lineTo(endX, endY);
  this.ctx.strokeStyle = this.hexToRgba(color, opacity);
  this.ctx.lineWidth = 1.5;
  this.ctx.stroke();

  // Draw arrowhead (filled triangle)
  this.ctx.beginPath();
  this.ctx.moveTo(endX, endY);
  this.ctx.lineTo(endX - arrowSize * Math.cos(angle - Math.PI / 6),
                   endY - arrowSize * Math.sin(angle - Math.PI / 6));
  this.ctx.lineTo(endX - arrowSize * Math.cos(angle + Math.PI / 6),
                   endY - arrowSize * Math.sin(angle + Math.PI / 6));
  this.ctx.closePath();
  this.ctx.fillStyle = this.hexToRgba(color, opacity);
  this.ctx.fill();
}
```

_Code Annotations:_

- `render` clears and redraws the full field each frame: origin dot first, then all arrows.
- `drawArrow` skips near-zero vectors (magnitude < 0.1), then draws a line from the sample point in the transformed direction, scaled by 0.3 for visual density, followed by a solid triangular arrowhead using the angle.
- Arrow endpoints are offset by `scaledV * 0.3` to keep adjacent arrows from overlapping.

### The Math Connection

The gradient encodes the operator norm visually. Points where $\|(A-I)\vec{x}\|$ is large (near the spectral radius direction) appear red; points where displacement is small (near the kernel of $A - I$, i.e., fixed-point eigenvectors with eigenvalue 1) appear blue.

### The 'Why'

**Dynamic maxMag normalization:** Basing `maxMag` on the current frame's samples ensures the full color range is always used, regardless of the absolute scale of the transformation. A matrix with $\max \|D\| = 0.01$ still shows the full blue→red spectrum.

---

## Block 3: Arrow Rendering

### The Logic

`drawArrow(ctx, from, displacement, color, scale)` draws a line from the sample point in the direction of $\vec{d}$ with an arrowhead. `scale` (default 0.8) adjusts arrow length to prevent overlap between adjacent sample points. The arrowhead is a 4px solid triangle. Arrows are clipped to the canvas viewport.

```typescript
renderColorByMagnitude(): void {
  this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  if (this.options.showOrigin) this.drawOrigin();

  let maxMag = 0;
  for (let i = 0; i < this.field.length; i++) {
    for (let j = 0; j < this.field[i].length; j++) {
      maxMag = Math.max(maxMag, this.field[i][j].magnitude);
    }
  }

  for (let i = 0; i < this.field.length; i++) {
    for (let j = 0; j < this.field[i].length; j++) {
      const field = this.field[i][j];
      const normalizedMag = maxMag > 0 ? field.magnitude / maxMag : 0;
      const r = Math.floor(255 * normalizedMag);
      const b = Math.floor(255 * (1 - normalizedMag));
      const color = `rgba(${r}, 100, ${b}, ${this.options.opacity})`;
      this.drawColoredArrow(field, color);
    }
  }
}

private drawColoredArrow(field: VectorField, color: string): void {
  // ... same geometry as drawArrow but with per-arrow custom color ...
  this.ctx.strokeStyle = color;
  this.ctx.lineWidth = 2;
  // ... line and arrowhead with filled triangle ...
}

getFieldAt(x: number, y: number): VectorField | undefined {
  const { arrowSpacing } = this.options;
  const i = Math.floor(x / arrowSpacing);
  const j = Math.floor(y / arrowSpacing);
  if (i >= 0 && i < this.field.length && j >= 0 && j < this.field[0]?.length) {
    return this.field[i][j];
  }
  return undefined;
}
```

_Code Annotations:_

- `renderColorByMagnitude` first scans the entire field for `maxMag`, then normalizes each arrow's magnitude to [0,1] and maps it to a blue-to-red color channel split: `r = 255*t`, `b = 255*(1-t)`, green fixed at 100.
- `drawColoredArrow` reuses the same arrow geometry logic but accepts a per-arrow color string instead of the global `options.color`.
- `getFieldAt` converts canvas pixel coordinates to grid indices for hit-testing / tooltip lookups.

### The 'Why'

**Length scaling factor:** Without scaling, arrows at adjacent sample points can overlap when the displacement is large relative to the grid spacing. The 0.8 factor leaves 20% visual gap between neighboring arrow tips.

---

## Key Functions & Methods

| Method                                     | Description                                 |
| ------------------------------------------ | ------------------------------------------- |
| `setMatrix(matrix)`                        | Set transformation matrix (null to disable) |
| `setDensity(px)`                           | Set sample spacing in pixels                |
| `render(ctx, viewport)`                    | Draw flow field                             |
| `magnitudeColor(mag, maxMag)`              | Blue→red gradient mapping                   |
| `drawArrow(ctx, from, disp, color, scale)` | Single arrow render                         |

## System Dependencies

- Canvas 2D API
- `Mat2x2` type from `../../lib/math/types`
- `Viewport` type from `../../types`

## ⚠️ Edge Cases & Stability Concerns

- **Identity matrix:** $A - I = 0$ → all displacements are zero → all arrows have zero length. The field renders invisible; consider showing a "no transformation" indicator.
- **Very large displacement:** When $\|D\|$ exceeds the viewport bounds, arrows extend beyond the canvas. Clipping prevents visual artifacts but the arrow may appear truncated.
- **Zero matrix:** $A = 0$ → displacement $= -\vec{x}$ (massive flow toward origin). All points converge visually at center, potentially cluttering the origin.
