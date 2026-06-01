---
aliases:
  - GramSchmidt.ts
tags:
  - blueprint
  - feature
  - geometry
  - linear-algebra
  - gram-schmidt
  - orthonormalization
  - canvas-2d
type: file
related:
  - '[[gram-schmidt.ts]]'
  - '[[vector2d.ts]]'
tests: []
tested_by: []
---

# 📐 Gram-Schmidt — Orthonormalization Process

**Path:** `src/features/visualizers/GramSchmidt.ts`
**Role:** Step-by-step animated visualizer for the Gram-Schmidt orthonormalization process on 2D vectors.

---

## Block 1: Process Management

### The Logic

A 5-state FSM (`GSStep` = `'input' | 'project' | 'subtract' | 'normalize' | 'complete'`) drives animation. `stepDuration` (default 1500ms) controls time per step. `startAnimation()` / `stopAnimation()` manage the `requestAnimationFrame` loop. Progress $0 \to 1$ is computed from elapsed time. Three output arrays: `orthogonal[]`, `normalized[]`, `projections[][]`.

```typescript
setVectors(vectors: Vec2[]): void {
  this.vectors = vectors;
  this.state.totalVectors = vectors.length;
  this.reset();
}

reset(): void {
  this.orthogonal = [];
  this.normalized = [];
  this.projections = [];
  this.state = {
    currentStep: 'input',
    currentVector: 0,
    totalVectors: this.vectors.length,
    isPlaying: false,
    progress: 0,
  };
}

// ...

nextStep(): void {
  const steps: GSStep[] = ['input', 'project', 'subtract', 'normalize', 'complete'];
  const currentIndex = steps.indexOf(this.state.currentStep);

  if (this.state.currentVector < this.vectors.length) {
    this.processVector(this.state.currentVector);
    this.state.currentVector++;
  }

  if (currentIndex < steps.length - 1) {
    this.state.currentStep = steps[currentIndex + 1];
  } else {
    this.state.currentStep = 'input';
  }
  this.state.progress = 0;
}
```

_Code Annotations:_

- `setVectors` delegates to `reset()`, ensuring all intermediate state (`orthogonal`, `normalized`, `projections`) is cleared when the input changes.
- `nextStep` processes the current vector _before_ advancing the FSM step, so the algorithmic work happens synchronously with the state transition.
- The FSM wraps from `'complete'` back to `'input'`, enabling repeated demonstrations.

### The Math Connection

Gram-Schmidt takes $\{\vec{v}_1, \vec{v}_2, \dots\}$ and produces orthonormal $\{\vec{u}_1, \vec{u}_2, \dots\}$:

1. **Input:** Accept $\vec{v}_k$
2. **Project:** $\text{proj}_{\vec{u}_i}(\vec{v}_k) = \frac{\vec{v}_k \cdot \vec{u}_i}{\|\vec{u}_i\|^2}\vec{u}_i$
3. **Subtract:** $\vec{w}_k = \vec{v}_k - \sum_{i<k} \text{proj}_{\vec{u}_i}(\vec{v}_k)$
4. **Normalize:** $\vec{u}_k = \frac{\vec{w}_k}{\|\vec{w}_k\|}$
5. **Complete:** Orthonormal basis ready

### The 'Why'

**Flat state machine:** Rather than a recursive pipeline, a flat FSM ensures each animation step is independently controllable and resumable.

---

## Block 2: Gram-Schmidt Algorithm

### The Logic

`processVector(index)` iterates over `this.normalized`, computing $\text{proj}_{\vec{u}}(\vec{v})$ and subtracting. The projection uses dot product $\vec{u} \cdot \vec{v}$ divided by $\|\vec{v}\|^2$, guarded by `magSq < 1e-10`. After subtraction, normalization guards with `mag > 1e-10`.

```typescript
private processVector(index: number): void {
  if (index >= this.vectors.length) return;

  let v = this.vectors[index];

  // Subtract projections onto previous orthogonal vectors
  for (const u of this.normalized) {
    const proj = this.project(v, u);
    v = { x: v.x - proj.x, y: v.y - proj.y };
  }

  // Normalize
  const mag = Math.sqrt(v.x * v.x + v.y * v.y);
  if (mag > 1e-10) {
    this.orthogonal.push({ x: v.x, y: v.y });
    this.normalized.push({ x: v.x / mag, y: v.y / mag });
  }
}

// ...

private project(u: Vec2, v: Vec2): Vec2 {
  const dot = u.x * v.x + u.y * v.y;
  const magSq = v.x * v.x + v.y * v.y;
  if (magSq < 1e-10) return { x: 0, y: 0 };
  return {
    x: (dot / magSq) * v.x,
    y: (dot / magSq) * v.y,
  };
}
```

_Code Annotations:_

- `processVector` starts from the original vector and cumulatively subtracts each projection — this is the sequential Gram-Schmidt approach, not the modified version, but for 2D the difference is negligible.
- The `project` function uses parameter order `(u, v)` where `u` is the vector being projected and `v` is the target — the formula computes $\frac{\vec{u} \cdot \vec{v}}{\|\vec{v}\|^2}\vec{v}$.
- Vectors with near-zero magnitude after projection subtraction are silently dropped rather than producing a zero-length normalized vector.

### The 'Why'

**1e-10 guard:** If $\|\vec{w}_k\| < 10^{-10}$ after subtracting projections, the vectors are nearly linearly dependent. The guard prevents division by zero and silently drops the degenerate vector.

---

## Block 3: Animation & Rendering

### The Logic

`animate()` uses `performance.now()` to compute progress within the current step, auto-advancing via `nextStep()` when progress reaches 1. `render()` clears the canvas, draws a minimal grid, then delegates to `drawCurrentStep` which renders original, orthogonal, and normalized vectors with alpha-fading for already-processed vectors.

```typescript
private animate(): void {
  if (!this.state.isPlaying) return;

  const now = performance.now();
  if (!this.stepStartTime) { this.stepStartTime = now; }

  const elapsed = now - this.stepStartTime;
  this.state.progress = Math.min(elapsed / this.config.stepDuration, 1);

  if (this.state.progress >= 1) {
    this.nextStep();
    this.stepStartTime = null;
  }

  this.render();

  if (this.state.isPlaying) {
    this.animationFrame = requestAnimationFrame(() => this.animate());
  }
}

// ...

render(): void {
  const { width, height } = this.canvas;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = Math.min(width, height) / 4;

  this.ctx.clearRect(0, 0, width, height);
  this.drawGrid(centerX, centerY, scale);
  this.drawCurrentStep(centerX, centerY, scale);
  // ... step labels
}

// ...

private drawCurrentStep(centerX: number, centerY: number, scale: number): void {
  const { currentVector } = this.state;

  // Draw original vectors
  if (this.config.showOriginal) {
    for (let i = 0; i < this.vectors.length; i++) {
      const alpha = i < currentVector ? 0.3 : this.config.opacity;
      this.drawVector(centerX, centerY,
        this.vectors[i].x * scale, this.vectors[i].y * scale,
        this.config.vectorColor, alpha);
    }
  }

  // Draw orthogonal vectors
  if (this.config.showOrthogonal && this.orthogonal.length > 0) {
    for (const o of this.orthogonal) {
      this.drawVector(centerX, centerY, o.x * scale, o.y * scale,
        this.config.orthogonalColor, this.config.opacity);
    }
  }

  // Draw normalized vectors
  if (this.config.showNormalized && this.normalized.length > 0) {
    for (const n of this.normalized) {
      this.drawVector(centerX, centerY, n.x * scale, n.y * scale,
        this.config.normalizedColor, this.config.opacity);
    }
  }
}
```

_Code Annotations:_

- Already-processed original vectors fade to `alpha = 0.3`, visually distinguishing them from the vector currently being worked on.
- `drawCurrentStep` draws all three sets (original, orthogonal, normalized) in separate layers with distinct colors, so the transformation from input to output is immediately visible.
- `animate` nulls `stepStartTime` after auto-advancing, so the next step's timer starts from zero on the following frame.

---

## Key Functions & Methods

| Method                                 | Description                                                |
| -------------------------------------- | ---------------------------------------------------------- |
| `setVectors(vectors)`                  | Set input vectors and reset                                |
| `startAnimation()` / `stopAnimation()` | Control step animation loop                                |
| `nextStep()`                           | Advance FSM                                                |
| `getResult()`                          | Get original, orthogonal, normalized vectors + projections |
| `render()`                             | Draw current step visualization                            |

## System Dependencies

- `Vec2` type from `../../lib/math/types`
- `orthonormalize` from `../../lib/math/gram-schmidt`
- Canvas 2D API

## ⚠️ Edge Cases & Stability Concerns

- **Linearly dependent input:** Second parallel vector gets near-zero magnitude after projection subtraction; silently dropped by the `1e-10` guard.
- **Animation frame leak:** `stopAnimation()` must be called on unmount to prevent `requestAnimationFrame` loop persistence.
