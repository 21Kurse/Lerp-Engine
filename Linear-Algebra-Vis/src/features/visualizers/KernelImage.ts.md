---
aliases:
  - KernelImage.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - kernel
  - null-space
  - image
  - range
  - canvas-2d
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[SpanShading.ts]]'
tests: []
tested_by: []
---

# 🔴 Kernel/Image — Null Space & Range

**Path:** `src/features/visualizers/KernelImage.ts`
**Role:** Visualizes the kernel (null space) and image (range/column space) of a 2×2 matrix.

---

## Block 1: Kernel/Image Computation

### The Logic

`computeKernelImage()` handles three cases:

1. **Zero matrix** ($A = 0$): Rank 0, kernel is all $\mathbb{R}^2$, image is $\{0\}$
2. **Full rank** ($|\det| > 10^{-10}$): Kernel is $\{\vec{0}\}$, image is all $\mathbb{R}^2$, rank 2
3. **Rank 1** ($\det = 0$): Kernel direction from solving $ax + by = 0$, yielding $(b, -a)$ or $(d, -c)$; image direction from first non-zero column

```typescript
setMatrix(matrix: Mat2x2): void {
  this.matrix = matrix;
  this.result = this.computeKernelImage();
}

// ...

private computeKernelImage(): KernelResult {
  const det = this.matrix.a * this.matrix.d - this.matrix.b * this.matrix.c;
  const { a, b, c, d } = this.matrix;

  // Check if matrix is zero
  const isZero = a === 0 && b === 0 && c === 0 && d === 0;
  if (isZero) {
    return { hasKernel: true, kernelVector: null, imageVector: null,
             determinant: 0, rank: 0 };
  }

  // If determinant is non-zero, matrix is full rank
  if (Math.abs(det) > 1e-10) {
    return { hasKernel: false, kernelVector: null, imageVector: null,
             determinant: det, rank: 2 };
  }

  // Matrix is singular (rank 1) — find kernel and image directions
  let kernelVector: { x: number; y: number } | null = null;
  let imageVector: { x: number; y: number } | null = null;

  if (Math.abs(a) > Math.abs(b)) {
    // Use first row: ax + by = 0 => kernel direction (b, -a)
    const mag = Math.sqrt(b * b + a * a);
    kernelVector = { x: b / mag, y: -a / mag };
  } else if (Math.abs(b) > 1e-10) {
    const mag = Math.sqrt(b * b + a * a);
    kernelVector = { x: b / mag, y: -a / mag };
  } else if (Math.abs(c) > Math.abs(d)) {
    // Use second row
    const mag = Math.sqrt(d * d + c * c);
    kernelVector = { x: d / mag, y: -c / mag };
  } else if (Math.abs(d) > 1e-10) {
    const mag = Math.sqrt(d * d + c * c);
    kernelVector = { x: d / mag, y: -c / mag };
  }

  // Image direction from first non-zero column
  const col1Mag = Math.sqrt(a * a + c * c);
  const col2Mag = Math.sqrt(b * b + d * d);
  if (col1Mag > 1e-10) {
    imageVector = { x: a / col1Mag, y: c / col1Mag };
  } else if (col2Mag > 1e-10) {
    imageVector = { x: b / col2Mag, y: d / col2Mag };
  }

  return { hasKernel: true, kernelVector, imageVector, determinant: 0, rank: 1 };
}
```

_Code Annotations:_

- The zero-matrix check uses strict equality (`=== 0`) rather than a tolerance — only the exact zero matrix produces rank 0.
- The kernel direction is normalized (`/ mag`) so both `kernelVector` and `imageVector` are unit vectors, simplifying the renderer.
- Row-priority selection (`|a| > |b|`, then fallback to second row) avoids dividing by near-zero coefficients, keeping the extraction numerically stable.

### The Math Connection

$\ker(A) = \{\vec{v} : A\vec{v} = \vec{0}\}$ and $\text{Im}(A) = \{A\vec{v} : \vec{v} \in \mathbb{R}^2\}$. By the Rank-Nullity Theorem: $\text{rank}(A) + \text{nullity}(A) = 2$. For singular matrices, $\ker(A)$ is a line through origin and $\text{Im}(A)$ is the column space (also a line).

### The 'Why'

**Multiple kernel extraction strategies:** The code tries rows in priority order (`a > b`, then `c > d`) to find the best-conditioned equation, avoiding division by near-zero values.

---

## Block 2: Visualization

### The Logic

Kernel (red) and image (blue) lines drawn bidirectionally with arrowheads on both ends. Transformed basis vectors $\hat{i} \to (a,c)$, $\hat{j} \to (b,d)$ drawn as standard arrows. Info bar shows rank, determinant, singularity status.

```typescript
render(): void {
  const { width, height } = this.canvas;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = Math.min(width, height) / 3;

  this.ctx.clearRect(0, 0, width, height);

  if (this.config.showGrid) {
    this.drawGrid(centerX, centerY, scale);
  }

  // Draw kernel (null space)
  if (this.config.showKernel && this.result.hasKernel && this.result.kernelVector) {
    this.drawKernelLine(centerX, centerY, scale);
  }

  // Draw image (range)
  if (this.config.showImage && this.result.imageVector) {
    this.drawImageLine(centerX, centerY, scale);
  }

  // Draw vectors
  if (this.config.showVectors) {
    this.drawTransformedVectors(centerX, centerY, scale);
  }

  // Draw info
  if (this.config.showLabels) {
    this.drawInfo(width, height);
  }
}

// ...

private drawKernelLine(centerX: number, centerY: number, scale: number): void {
  const { kernelVector } = this.result;
  if (!kernelVector) return;

  const length = Math.max(scale * 2, 200);
  const x = kernelVector.x * length;
  const y = kernelVector.y * length;

  this.ctx.strokeStyle = this.config.kernelColor;
  this.ctx.lineWidth = 3;
  this.ctx.globalAlpha = this.config.opacity;

  this.ctx.beginPath();
  this.ctx.moveTo(centerX - x, centerY - y);
  this.ctx.lineTo(centerX + x, centerY + y);
  this.ctx.stroke();

  // Arrowheads on both ends
  this.drawArrowhead(centerX + x, centerY + y, Math.atan2(y, x), this.config.kernelColor);
  this.drawArrowhead(centerX - x, centerY - y, Math.atan2(-y, -x), this.config.kernelColor);

  this.ctx.globalAlpha = 1;
  // ... label
}

// ...

private drawImageLine(centerX: number, centerY: number, scale: number): void {
  const { imageVector } = this.result;
  if (!imageVector) return;

  const length = Math.max(scale * 2, 200);
  const x = imageVector.x * length;
  const y = imageVector.y * length;

  this.ctx.strokeStyle = this.config.imageColor;
  this.ctx.lineWidth = 3;
  this.ctx.globalAlpha = this.config.opacity;

  this.ctx.beginPath();
  this.ctx.moveTo(centerX - x, centerY - y);
  this.ctx.lineTo(centerX + x, centerY + y);
  this.ctx.stroke();

  this.drawArrowhead(centerX + x, centerY + y, Math.atan2(y, x), this.config.imageColor);
  this.drawArrowhead(centerX - x, centerY - y, Math.atan2(-y, -x), this.config.imageColor);

  this.ctx.globalAlpha = 1;
  // ... label
}
```

_Code Annotations:_

- Both kernel and image lines use `Math.max(scale * 2, 200)` for length, ensuring a minimum 200px line even when the canvas scale is very small.
- Bidirectional arrowheads (positive and negative directions) convey that the kernel/image are subspaces — infinite lines through the origin, not rays.
- `drawImageLine` and `drawKernelLine` follow identical structure, differing only in color and the vector source (`imageVector` vs `kernelVector`).

### The Math Connection

For singular 2×2 matrices, $\ker(A) \perp \text{Im}(A^T)$ by the fundamental theorem of linear algebra. Bidirectional arrows convey subspaces as infinite lines through origin.

---

## Block 3: Visual Elements — Transformed Vectors, Arrow & Info

### The Logic

`drawTransformedVectors` renders the transformed basis vectors $\hat{i} \to (a,c)$ and $\hat{j} \to (b,d)$ as colored arrows. `drawArrow` draws a shaft and 10px triangular arrowhead. `drawInfo` composes a one-line status string with rank, determinant, and singularity.

```typescript
private drawTransformedVectors(centerX: number, centerY: number, scale: number): void {
  const { a, b, c, d } = this.matrix;

  // Transform i-hat (1, 0) -> (a, c)
  this.drawArrow(centerX, centerY, centerX + a * scale, centerY + c * scale, '#e74c3c');

  // Transform j-hat (0, 1) -> (b, d)
  this.drawArrow(centerX, centerY, centerX + b * scale, centerY + d * scale, '#3498db');
}

// ...

private drawArrow(x1: number, y1: number, x2: number, y2: number, color: string): void {
  const headLen = 10;
  const angle = Math.atan2(y2 - y1, x2 - x1);

  this.ctx.beginPath();
  this.ctx.moveTo(x1, y1);
  this.ctx.lineTo(x2, y2);
  this.ctx.strokeStyle = color;
  this.ctx.lineWidth = 2;
  this.ctx.stroke();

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

// ...

private drawInfo(width: number, height: number): void {
  const { rank, determinant, hasKernel } = this.result;
  this.ctx.font = '14px sans-serif';
  this.ctx.textAlign = 'left';
  this.ctx.fillStyle = '#333';

  let info = `Rank: ${rank}`;
  info += ` | det: ${determinant.toFixed(3)}`;
  if (hasKernel) { info += ' | Singular'; }
  this.ctx.fillText(info, 10, height - 10);
}
```

_Code Annotations:_

- The transformed i-hat and j-hat use hardcoded red/blue colors (`'#e74c3c'`, `'#3498db'`) rather than config, making them visually consistent regardless of kernel/image color settings.
- `drawArrow` uses `lineWidth = 2` (thinner than the 3px kernel/image lines) so basis vectors don't visually compete with the subspace lines.
- `drawInfo` concatenates rank, determinant, and singularity into a single bottom-left line, keeping the information compact.

---

## Key Functions & Methods

| Method              | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `setMatrix(matrix)` | Set 2×2 matrix and recompute                            |
| `getResult()`       | Get `KernelResult` with rank, det, kernel/image vectors |
| `render()`          | Draw full kernel/image visualization                    |

## System Dependencies

- `Mat2x2` type from `../../lib/math/types`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Near-singular matrices:** `1e-10` threshold may misclassify $\det \approx 10^{-11}$ as full-rank.
- **Zero matrix:** Both `kernelVector` and `imageVector` are `null`; renderer skips drawing lines.
