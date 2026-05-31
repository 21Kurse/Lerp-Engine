---
aliases:
  - performance.ts
tags:
  - blueprint
  - renderer
  - performance
  - diagnostics
  - graphics
  - state-tracking
type: file
related:
  - '[[types.ts]]'
  - '[[layers.ts]]'
  - '[[threejs-scene-objects.ts]]'
tests: []
tested_by: []
---

# 🎨 Performance Monitoring & Metadata

**Path:** `src/lib/renderer/performance.ts`  
**Role:** Configuration and runtime monitoring of graphics performance tiers and rendering framerates.  
**🧠 Graphics & Rendering Pipeline:** Classified into performance tiers, this file prevents graphics bottlenecks by warning users or limiting feature toggling for heavy visualizers (like 3D determinant volume, transparency sorting, alpha blending) and tracks active rendering frame intervals via `FPSMonitor`.

---

## Pipeline & State Architecture

The performance manager dynamically assesses rendering performance during runtime:

- **State Feedback:** The `FPSMonitor` monitors frame intervals. If the framerate falls below 30 FPS, the visualizer state engine triggers warnings or automatically switches to lower performance presets.
- **Visualizer Metadata:** Establishes which visualizer features can run concurrently without breaching the typical 16.6ms rendering budget per frame.

---

## Block 1: Performance Tier Definitions & Metadata

### The Logic

```typescript
/**
 * Performance Tiers:
 * - 'low': Minimal impact (< 5% frame time), safe to enable
 * - 'medium': Noticeable impact (5-15% frame time), show warning
 * - 'high': Significant impact (> 15% frame time), require confirmation
 */

export type PerformanceTier = 'low' | 'medium' | 'high';

export interface VisualizerPerformance {
  id: string;
  label: string;
  tier2D: PerformanceTier;
  tier3D: PerformanceTier;
  description: string;
  warning?: string;
}

/**
 * Performance metadata for all visualizers
 */
export const VISUALIZER_PERFORMANCE: Record<string, VisualizerPerformance> = {
  // Geometric Properties
  eigenvectors: {
    id: 'eigenvectors',
    label: 'Eigenvectors',
    tier2D: 'low',
    tier3D: 'medium',
    description: 'Displays eigenvector directions',
  },
  basisVectors: {
    id: 'basisVectors',
    label: 'Basis Vectors',
    tier2D: 'low',
    tier3D: 'low',
    description: 'Shows transformed basis vectors i, j, k',
  },
  determinant: {
    id: 'determinant',
    label: 'Determinant Area/Volume',
    tier2D: 'low',
    tier3D: 'high',
    description: 'Visualizes determinant as geometric area (2D) or volume (3D)',
    warning: '3D volume rendering uses transparency sorting and may cause lag on slower devices.',
  },
  spanShading: {
    id: 'spanShading',
    label: 'Span Shading',
    tier2D: 'low',
    tier3D: 'high',
    description: 'Shows the span region of selected vectors',
    warning:
      '3D span shading requires alpha blending and depth sorting which may reduce framerates.',
  },
  kernelImage: {
    id: 'kernelImage',
    label: 'Kernel & Image',
    tier2D: 'medium',
    tier3D: 'high',
    description: 'Displays kernel and image subspaces',
    warning: 'Multiple transparent planes may impact performance.',
  },

  // Advanced Operations
  svd: {
    id: 'svd',
    label: 'SVD Decomposition',
    tier2D: 'medium',
    tier3D: 'high',
    description: 'Singular Value Decomposition visualization',
    warning: 'Complex geometry with multiple components.',
  },
  gramSchmidt: {
    id: 'gramSchmidt',
    label: 'Gram-Schmidt',
    tier2D: 'low',
    tier3D: 'medium',
    description: 'Orthogonalization process visualization',
  },
  leastSquares: {
    id: 'leastSquares',
    label: 'Least Squares',
    tier2D: 'medium',
    tier3D: 'high',
    description: 'Least squares fit visualization',
    warning: 'Multiple data points and regression lines.',
  },
  projectionSnapper: {
    id: 'projectionSnapper',
    label: 'Projection Snapper',
    tier2D: 'low',
    tier3D: 'medium',
    description: 'Interactive projection visualization',
  },
} as const;
```

_Code Annotations:_ Visualizers are classified based on rendering complexity in 2D vs. 3D. 3D options utilizing alpha blending, depth sorting, transparency, or multiple coordinate mesh planes are marked `high` tier performance.

### The Render Pipeline & State Flow

1. **Feature Evaluation:** Before a visualizer is toggled in the UI, the state engine queries `VISUALIZER_PERFORMANCE` to display appropriate warnings or prompt confirmation.
2. **Resource Throttling:** Restricts multiple overlapping complex shaders (like transparency blending in 3D span shading + 3D SVD + 3D determinant) that would exceed GPU limits.

### The 'Why' (Memory & GPU Efficiency)

- **Transparency Bottleneck (3D Volume & Span):** Rasterizing transparent geometry requires depth sorting (CPU-intensive sorting of polygons back-to-front every frame) and causes GPU overdraw (pixels colored multiple times). By identifying these elements as `high` performance tier, the application manages load and avoids performance drops.

---

## Block 2: Performance Evaluation Helpers

### The Logic

```typescript
/**
 * Get performance info for a visualizer
 */
export function getVisualizerPerformance(
  id: string,
  is3D: boolean
): VisualizerPerformance | undefined {
  const perf = VISUALIZER_PERFORMANCE[id];
  if (!perf) return undefined;
  return { ...perf, tier2D: is3D ? perf.tier3D : perf.tier2D } as any;
}

/**
 * Check if a visualizer should show a warning
 */
export function needsPerformanceWarning(id: string, is3D: boolean): boolean {
  const perf = VISUALIZER_PERFORMANCE[id];
  if (!perf) return false;
  const tier = is3D ? perf.tier3D : perf.tier2D;
  return tier === 'high';
}

/**
 * Get warning message for a visualizer
 */
export function getPerformanceWarning(id: string, is3D: boolean): string | null {
  const perf = VISUALIZER_PERFORMANCE[id];
  if (!perf || !perf.warning) return null;
  const tier = is3D ? perf.tier3D : perf.tier2D;
  if (tier === 'high' || tier === 'medium') {
    return perf.warning;
  }
  return null;
}
```

_Code Annotations:_ Compact query helpers that determine warning eligibility based on the active dimension flag (`is3D`).

### The Render Pipeline & State Flow

1. **Warning Check:** When rendering 3D grids and matrices, the system pulls warning strings directly to update DOM tooltips.
2. **Context Adaptation:** Automatically switches performance parameters depending on whether the drawing target is a 2D Canvas or a WebGL 3D context.

### The 'Why' (Memory & GPU Efficiency)

- **Static Map Queries:** These helpers use direct lookup calls without performing list filtering or allocating memory blocks, maintaining O(1) time complexity and leaving no footprint for GC.

---

## Block 3: FPS Monitor Engine

### The Logic

```typescript
/**
 * FPS Monitor class for performance tracking
 */
export class FPSMonitor {
  private frames: number = 0;
  private lastTime: number = 0;
  private fps: number = 60;
  private callback?: (fps: number) => void;

  constructor(callback?: (fps: number) => void) {
    this.callback = callback;
    this.lastTime = performance.now();
  }

  tick(): void {
    this.frames++;
    const now = performance.now();
    const elapsed = now - this.lastTime;

    if (elapsed >= 1000) {
      this.fps = Math.round((this.frames * 1000) / elapsed);
      this.frames = 0;
      this.lastTime = now;
      this.callback?.(this.fps);
    }
  }

  getFPS(): number {
    return this.fps;
  }

  isLowPerformance(): boolean {
    return this.fps < 30;
  }
}
```

_Code Annotations:_ `FPSMonitor` uses the high-precision browser clock (`performance.now()`) to track delta frames inside `requestAnimationFrame` loops.

### The Render Pipeline & State Flow

1. **Loop Tick Integration:** The active renderer calls `monitor.tick()` at the end of every frame pass.
2. **Delta Measurement:** Once 1000ms passes, the monitor computes the average frame rate and issues a callback.
3. **Throttling Action:** The application checks `isLowPerformance()` to disable high-overhead effects or warn the user.

### The 'Why' (Memory & GPU Efficiency)

- **Garbage-Free Metrics:** The class uses simple primitive fields (`number`) instead of allocating arrays of time samples. Calculations are in-place, eliminating GC sweeps on tick-paths.
- **Clock Precision:** Enforcing `performance.now()` instead of `Date.now()` prevents precision errors from system time sync interrupts, which could lead to incorrect frame drop notifications.

---

## ⚠️ Rendering Bottlenecks & Stability Concerns

- **Frame Blocking Callback:** The callback `this.callback?.(this.fps)` runs on the rendering thread. If the callback mutates React state, it can cause heavy layout calculations that block the thread and cause frame drops. Callbacks must be lightweight or debounced.
- **Orphaned Monitors:** If visualizer pages mount and unmount without calling `dispose` on their animation loops, multiple FPS monitors could run in parallel, leaking resources.
