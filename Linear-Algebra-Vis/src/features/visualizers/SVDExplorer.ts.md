---
aliases:
  - SVDExplorer.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - svd
  - singular-value
  - decomposition
  - canvas-2d
type: file
related:
  - '[[svd.ts]]'
  - '[[matrix2x2.ts]]'
tests: []
tested_by: []
---

# 🔬 SVD Explorer — Singular Value Decomposition

**Path:** `src/features/visualizers/SVDExplorer.ts`
**Role:** Animated step-by-step visualization of the SVD decomposition $M = U \Sigma V^T$ as three sequential transformations.

---

## Block 1: SVD Setup & Animation

### The Logic

`SVDExplorer` uses a 5-state FSM: `'original' | 'VT' | 'Sigma' | 'U' | 'reconstructed'`. On `setMatrix(matrix)`, `svd2x2(matrix)` computes the decomposition. `startAnimation()` cycles through states with `stepDuration` (default 2000ms) per step. `nextStep()` / `prevStep()` / `goToStep()` allow manual navigation.

```typescript
setMatrix(matrix: Mat2x2): void {
  this.matrix = matrix;
  this.svd = svd2x2(matrix);
}

// ...

startAnimation(): void {
  if (this.state.isPlaying) return;
  this.state.isPlaying = true;
  this.state.currentStep = 'original';
  this.state.progress = 0;
  this.stepStartTime = null;
  this.animate();
}

stopAnimation(): void {
  this.state.isPlaying = false;
  if (this.animationFrame !== null) {
    cancelAnimationFrame(this.animationFrame);
    this.animationFrame = null;
  }
}
```

_Code Annotations:_

- `setMatrix` immediately decomposes via `svd2x2`, storing the result for all subsequent render calls.
- `startAnimation` is idempotent — calling it while already playing returns early.
- `stopAnimation` cancels the pending `requestAnimationFrame` and nulls the handle to prevent double-cancellation.

### The Math Connection

Any $2 \times 2$ matrix decomposes as $M = U\Sigma V^T$ where:

- $V^T$: Rotation/reflection (orthogonal matrix)
- $\Sigma$: Scaling along principal axes (diagonal with singular values $\sigma_1, \sigma_2$)
- $U$: Final rotation (orthogonal matrix)

This shows any linear transformation = rotate → scale → rotate.

### The 'Why'

**Cyclic animation:** The state machine wraps around (`nextStep` uses modulo), creating a continuous loop that lets users observe the decomposition repeatedly without manual restart.

---

## Block 2: Step Navigation

### The Logic

`nextStep()` / `prevStep()` use modulo arithmetic on the ordered steps array to cycle. `goToStep(step)` resets progress and timestamp. The private `animate()` loop uses `performance.now()` to drive progress $0 \to 1$, auto-advancing when complete.

```typescript
nextStep(): void {
  const steps: SVDStep[] = ['original', 'VT', 'Sigma', 'U', 'reconstructed'];
  const currentIndex = steps.indexOf(this.state.currentStep);
  const nextIndex = (currentIndex + 1) % steps.length;
  this.goToStep(steps[nextIndex]);
}

prevStep(): void {
  const steps: SVDStep[] = ['original', 'VT', 'Sigma', 'U', 'reconstructed'];
  const currentIndex = steps.indexOf(this.state.currentStep);
  const prevIndex = (currentIndex - 1 + steps.length) % steps.length;
  this.goToStep(steps[prevIndex]);
}

goToStep(step: SVDStep): void {
  this.state.currentStep = step;
  this.state.progress = 0;
  this.stepStartTime = null;
}

// ...

private animate(): void {
  if (!this.state.isPlaying) return;

  const now = performance.now();
  if (!this.stepStartTime) { this.stepStartTime = now; }

  const elapsed = now - this.stepStartTime;
  this.state.progress = Math.min(elapsed / this.config.stepDuration, 1);

  if (this.state.progress >= 1) {
    this.nextStep();
  }

  this.render();

  if (this.state.isPlaying) {
    this.animationFrame = requestAnimationFrame(() => this.animate());
  }
}
```

_Code Annotations:_

- `prevStep` adds `steps.length` before the modulo to avoid negative indices in JavaScript.
- `goToStep` nulls `stepStartTime` so the next `animate()` frame resets the timer, ensuring the new step starts from progress 0.
- `animate` checks `isPlaying` at both entry and after `render()` to handle `stopAnimation()` called mid-frame.

### The Math Connection

The interpolation shows the transformation being "built up" step-by-step. At `VT` step $t=0.5$, the grid is halfway between identity and $V^T$. This makes the geometric action of each SVD component visually intuitive.

### The 'Why'

**Component-wise lerp for rotations:** Simple linear interpolation of matrix entries works adequately for the educational visualization. For production rotation interpolation, SLERP would be more accurate, but matrix lerp avoids the need for angle extraction and provides smooth visual transitions.

---

## Block 3: Rendering & Matrix Interpolation

### The Logic

`drawCurrentStep` interpolates between identity and each SVD component:

- `VT` step: `lerp(I, V^T, progress)`
- `Sigma` step: `lerp(I, Σ, progress)` applied after $V^T$
- `U` step: `lerp(I, U, progress)` applied after $\Sigma V^T$

`interpolateMatrix` does component-wise linear interpolation. `getPartialSigmaMatrix(t)` returns $\text{diag}(1 + (\sigma_1-1)t, \; 1 + (\sigma_2-1)t)$. Basis vectors and grid lines are drawn transformed by the current interpolated matrix.

```typescript
private drawCurrentStep(centerX: number, centerY: number, scale: number): void {
  const { currentStep, progress } = this.state;

  const Vt = this.svd?.Vt || { a: 1, b: 0, c: 0, d: 1 };
  const Sigma = this.getSigmaMatrix();
  const U = this.svd?.U || { a: 1, b: 0, c: 0, d: 1 };

  let transform: Mat2x2;
  switch (currentStep) {
    case 'original':
      transform = this.matrix; break;
    case 'VT':
      transform = this.interpolateMatrix({ a: 1, b: 0, c: 0, d: 1 }, Vt, progress); break;
    case 'Sigma':
      const partialSigma = this.getPartialSigmaMatrix(progress);
      transform = this.multiplyMatrices(partialSigma, Vt); break;
    case 'U':
      const fullSigmaVt = this.multiplyMatrices(Sigma, Vt);
      const partialU = this.interpolateMatrix({ a: 1, b: 0, c: 0, d: 1 }, U, progress);
      transform = this.multiplyMatrices(partialU, fullSigmaVt); break;
    case 'reconstructed':
      transform = this.matrix; break;
    default: transform = this.matrix;
  }
  this.drawTransformedGrid(transform, centerX, centerY, scale);
  this.drawTransformedVectors(transform, centerX, centerY, scale);
}

// ...

private interpolateMatrix(from: Mat2x2, to: Mat2x2, t: number): Mat2x2 {
  return {
    a: from.a + (to.a - from.a) * t,
    b: from.b + (to.b - from.b) * t,
    c: from.c + (to.c - from.c) * t,
    d: from.d + (to.d - from.d) * t,
  };
}

private getPartialSigmaMatrix(t: number): Mat2x2 {
  if (!this.svd) return { a: 1, b: 0, c: 0, d: 1 };
  const [s1, s2] = this.svd.singularValues;
  return { a: 1 + (s1 - 1) * t, b: 0, c: 0, d: 1 + (s2 - 1) * t };
}

private multiplyMatrices(A: Mat2x2, B: Mat2x2): Mat2x2 {
  return {
    a: A.a * B.a + A.b * B.c,
    b: A.a * B.b + A.b * B.d,
    c: A.c * B.a + A.d * B.c,
    d: A.c * B.b + A.d * B.d,
  };
}
```

_Code Annotations:_

- `getPartialSigmaMatrix` interpolates from the identity diagonal `(1,1)` to `(s1,s2)`, making the scaling "grow in" visually.
- `multiplyMatrices` applies standard 2x2 multiplication `AB`; note the `Sigma` step composes partial-sigma after Vt: `partialSigma * Vt`.
- The `reconstructed` and `original` cases both display the full matrix — they differ only in the step-label highlighting.

---

## Key Functions & Methods

| Method                                         | Description                     |
| ---------------------------------------------- | ------------------------------- |
| `setMatrix(matrix)`                            | Set matrix and compute SVD      |
| `startAnimation()` / `stopAnimation()`         | Control animation loop          |
| `nextStep()` / `prevStep()` / `goToStep(step)` | Navigate SVD steps              |
| `getSVD()`                                     | Get raw SVD result              |
| `render()`                                     | Draw current step visualization |

## System Dependencies

- `Mat2x2` type from `../../lib/math/types`
- `svd2x2`, `SVDResult2x2` from `../../lib/math/svd`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Singular matrix:** SVD still valid — $\sigma_2 = 0$. The Sigma step shows space collapsing to a line.
- **Negative determinant:** One singular value may be negative, showing orientation reversal in the scaling step.
