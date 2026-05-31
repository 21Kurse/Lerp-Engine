---
aliases:
  - types.ts
tags:
  - blueprint
  - renderer
  - types
  - graphics
  - state-tracking
type: file
related:
  - '[[layers.ts]]'
  - '[[threejs-scene-manager.ts]]'
  - '[[threejs-scene-objects.ts]]'
  - '[[InfiniteViewport.ts]]'
tests: []
tested_by: []
---

# 🎨 Renderer Type Definitions

**Path:** `src/lib/renderer/types.ts`  
**Role:** Central definitions for 2D and 3D rendering pipeline state models, color themes, and layers.  
**🧠 Graphics & Rendering Pipeline:** This file defines the unified state schemas (`RenderState` and `RenderState3D`) consumed by the canvas drawing loops and WebGL scene builders. It isolates rendering state from the underlying mathematical structures and React logic, allowing the drawing routines to be pure functions of the rendering state.

---

## Pipeline & State Architecture

The types in this file establish the interface boundaries for the render loop:

- **State Synchronization:** React components mutate the global state (e.g. vector coordinate changes via dragging, theme toggles, visualizer checkboxes). This state is serialized and passed into the render loop as a read-only `RenderState` or `RenderState3D` payload.
- **Memory Allocation Profile:** Instantiating new state objects on every frame introduces garbage collection overhead. This architecture defines clean, structured interfaces where existing state properties can be updated in-place or passed down as light references rather than reallocating classes.

---

## Block 1: Imports & Canvas Theme

### The Logic

```typescript
import type {
  Vector2D,
  Matrix2x2,
  Viewport,
  ComputedResult,
  Vector3D,
  Matrix3x3,
  ComputedResult3D,
  EigenPair,
  ComplexEigenPair,
} from '../../types/index';
import type { SVDResult2x2 } from '../math/svd';
import type { ExtraDrawable2D } from '../engine/LerpEngine';

/** Canvas-relevant theme colors passed into the render loop. */
export interface CanvasTheme {
  canvasBg: string;
  gridMinor: string;
  gridMajor: string;
  axisColor: string;
  tickLabelColor: string;
  tooltipBg: string;
  tooltipText: string;
}
```

_Code Annotations:_ The `CanvasTheme` interface specifies the hex strings needed to draw axes, grids, ticks, backgrounds, and interactive tooltips dynamically across different visual modes (Light vs. Dark themes).

### The Render Pipeline & State Flow

1. **Theme Resolution:** During a frame tick, the renderer references the active theme configuration (`CanvasTheme`) to apply stroke and fill styles to grid lines, axis paths, and ticks.
2. **Color Synchronization:** This separates the global CSS theme system from canvas drawing routines, allowing context redraws to dynamically inherit correct visual properties.

### The 'Why' (Memory & GPU Efficiency)

- **CSS Variable Extraction Avoidance:** Querying the DOM/CSS variables (`getComputedStyle`) on every frame tick is extremely slow and causes browser layout thrashing. By packing theme tokens into a static `CanvasTheme` structure, they are directly available for Canvas/WebGL contexts without DOM access.

---

## Block 2: 2D Canvas Render State & Draw Layer

### The Logic

```typescript
export interface RenderState {
  vectors: Vector2D[];
  matrices: Matrix2x2[];
  activeMatrixId: string | null;
  viewport: Viewport;
  hoveredVectorId: string | null;
  draggingVectorId: string | null;
  computedResults: ComputedResult[];
  canvasWidth: number;
  canvasHeight: number;
  /** Theme colors for canvas rendering */
  canvasTheme?: CanvasTheme;
  /** Active visualizer toggles */
  visualizerStates?: Record<string, boolean>;
  /** Selected vector IDs for specific visualizers */
  visualizerArgs?: Record<string, string[]>;
  /** Pre-computed eigen-decomposition result */
  eigenResult?: { real: EigenPair[]; complex: ComplexEigenPair[] } | null;
  /** Pre-computed Gram-Schmidt orthonormal basis */
  gramSchmidtBasis?: Array<{ x: number; y: number }>;
  /** Pre-computed SVD result */
  svdResult?: SVDResult2x2 | null;
  /** Transient visual elements from the animation engine (e.g. sliding vector in tip-to-tail) */
  extraDrawables?: ExtraDrawable2D[];
}

export type DrawLayer = (ctx: CanvasRenderingContext2D, state: RenderState) => void;
```

_Code Annotations:_ `RenderState` packs all state needed to render a frame: coordinates, sizes, user interactions (hovering, dragging), and mathematical components (eigenResults, SVD, Gram-Schmidt bases). `DrawLayer` defines the signature for a single layer rendering pass.

### The Render Pipeline & State Flow

1. **Multi-layer Composition:** The render loop loops through an array of `DrawLayer` functions (e.g., `drawGrid`, `drawAxes`, `drawVectors`), passing the Canvas 2D context and the active `RenderState` to each.
2. **Interaction Queries:** Toggles like `hoveredVectorId` and `draggingVectorId` allow renderers to draw highlight circles, outline boxes, and active drag states instantly.
3. **Pre-computation Injection:** To avoid calculating SVD, eigenvalues, or Gram-Schmidt orthonormalizations inside the rendering thread, these results are calculated beforehand and cached within the state.

### The 'Why' (Memory & GPU Efficiency)

- **Garbage Collection (GC) Mitigation:** Staging complex computations in the rendering loop can trigger allocations (temporary arrays, result objects). Injecting pre-computed values into `RenderState` stops allocations during the frame draw window, ensuring smooth 60fps performance.

---

## Block 3: 3D Render State

### The Logic

```typescript
// ── 3D render state (no viewport — camera handles projection) ──

export interface RenderState3D {
  vectors: Vector3D[];
  matrices: Matrix3x3[];
  activeMatrixId: string | null;
  hoveredVectorId: string | null;
  draggingVectorId: string | null;
  computedResults: ComputedResult3D[];
  canvasTheme?: CanvasTheme;
  visualizerStates?: Record<string, boolean>;
  visualizerArgs?: Record<string, string[]>;
}
```

_Code Annotations:_ `RenderState3D` is the 3D analog of `RenderState`. Unlike 2D, it has no `viewport` coordinate transformations here because Three.js's PerspectiveCamera handles matrix projection.

### The Render Pipeline & State Flow

1. **WebGL Scene Sync:** The Three.js scene builder parses `RenderState3D` each frame (or delta update) to reposition meshes, sprites, light directions, and volumes.
2. **Entity Instantiation Mapping:** Compares state vector items with scene objects and rebuilds/updates them accordingly.

### The 'Why' (Memory & GPU Efficiency)

- **Uniform Update Minimization:** By maintaining structured lists of matrices and vectors, the engine can identify delta-changes and update only modified buffer/uniform indices instead of blowing away the entire WebGL scene.

---

## ⚠️ Rendering Bottlenecks & Stability Concerns

- **Heap Pollution via Record Maps:** `visualizerStates?: Record<string, boolean>` relies on JS Object lookups. If accessed heavily, this can cause micro-allocations. A Map or bitwise flags are theoretically more performant, though a Record satisfies simple configuration.
- **Reference Changes:** If React forces a fresh `RenderState` object creation on every mouse move, garbage collection might cause minor micro-stuttering. Component reference stabilization is necessary.
