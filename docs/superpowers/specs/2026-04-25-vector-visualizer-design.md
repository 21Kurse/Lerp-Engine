---
name: 2D Vector & Matrix Visualizer Design
description: Full design spec for a Desmos-inspired 2D vector and matrix visualizer with layered canvas renderer, pure math engine, transformed grid overlay, eigenvectors/eigenvalues, and basis vectors. Built on Next.js App Router.
type: project
---

# 2D Vector & Matrix Visualizer — Design Spec

## Overview

A web-based interactive 2D vector and matrix visualizer with a Desmos-inspired dark theme. Users can add vectors, drag their heads freely on an infinite pannable/zoomable grid, edit coordinates directly in the sidebar, and perform vector operations (addition, subtraction, scalar multiplication, dot product, cross product). Additionally, users can add 2×2 matrices that transform vectors — displayed via a semi-transparent transformed grid overlay showing both the original space and transformed space. Eigenvectors, eigenvalues, and basis vectors are computed and visualized for each matrix. The architecture uses a pure TypeScript math engine decoupled from a layered Canvas 2D renderer, enabling a clean transition to 3D rendering in the future.

## Architecture: Layered Renderer + Pure Math Engine

### High-Level Structure

```
React App (Next.js App Router)
├── Sidebar Components (React UI)
│   ├── Vectors tab
│   │   ├── Vector cards with editable x/y inputs
│   │   └── Add/Delete vector buttons
│   ├── Matrices tab
│   │   ├── Matrix cards with editable 2×2 inputs
│   │   ├── Eigenvalue/eigenvector display
│   │   └── Add/Delete matrix buttons
│   ├── Operations panel (add, sub, scalar mul, dot, cross)
│   └── Zoom controls (+/-/reset)
├── CanvasRenderer Component
│   └── Renderer layers (draw order):
│       1. drawGrid(ctx, state)          — minor + major grid lines
│       2. drawAxes(ctx, state)          — numbered x/y axes with ticks
│       3. drawTransformedGrid(ctx,state)— semi-transparent transformed grid overlay
│       4. drawBasisVectors(ctx, state)  — matrix basis vectors (e1', e2')
│       5. drawEigenvectors(ctx, state)  — eigenvector arrows + labels
│       6. drawVectors(ctx, state)       — vector shafts, arrowheads, drag rings
│       7. drawTooltips(ctx, state)      — hover info (magnitude, angle)
└── Math Engine (pure TypeScript, zero DOM/Canvas deps)
    ├── Vector2D class + operations
    ├── Matrix2x2 class + eigenvectors/eigenvalues/basis
    ├── Viewport + world↔canvas transforms
    └── Operation result types
```

### Data Flow

React state is the single source of truth (vectors array, matrices array, viewport transform, hovered/dragged IDs). Pointer events on the canvas update React state and schedule a redraw via `requestAnimationFrame`. The renderer reads a read-only `RenderState` snapshot and composes draw layers. The math engine has no framework dependencies.

## File Structure

```
src/
├── app/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── VectorVisualizer.tsx        # Root component (state + layout)
│   ├── CanvasRenderer.tsx          # Canvas wrapper with pointer handlers
│   └── Sidebar/
│       ├── Sidebar.tsx             # Sidebar container with tabs (Vectors/Matrices)
│       ├── VectorCard.tsx          # Per-vector card (edit, delete, info)
│       ├── MatrixCard.tsx          # Per-matrix card (edit 2×2, delete, eigenvalues)
│       ├── OperationsPanel.tsx     # Operation buttons + results display
│       └── ZoomControls.tsx        # Zoom +/- and reset view
├── lib/
│   ├── math/
│   │   ├── vector2d.ts             # Vector2D class + operations
│   │   ├── matrix2x2.ts            # Matrix2x2 class + eigenvectors, eigenvalues, basis
│   │   └── viewport.ts             # Viewport (pan/zoom) + coord transforms
│   └── renderer/
│       ├── layers.ts               # All draw layer functions
│       └── types.ts                # RenderState interface
├── types/
│   └── index.ts                    # Vector2D, Matrix2x2, Viewport, OperationResult types
```

## Core Types

### Vector2D (Immutable)

```ts
interface Vector2D {
  readonly id: string;       // unique identifier for UI tracking
  readonly name: string;     // display label (a, b, c, ...)
  readonly x: number;        // world coordinate
  readonly y: number;        // world coordinate
  readonly color: string;    // hex color for rendering
}

// Computed properties
magnitude(v: Vector2D): number   // sqrt(x^2 + y^2)
angleDeg(v: Vector2D): number    // atan2(y, x) in degrees, [0, 360)
```

### Matrix2x2 (Immutable)

```ts
interface Matrix2x2 {
  readonly id: string;       // unique identifier for UI tracking
  readonly name: string;     // display label (A, B, C, ...)
  readonly a: number;        // [a b]
  readonly b: number;        // [c d]
  readonly c: number;
  readonly d: number;
  readonly color: string;    // hex color for rendering transformed grid/eigenvectors
}

// Computed properties
determinant(m: Matrix2x2): number
basisVectors(m: Matrix2x2): { e1: Vector2D, e2: Vector2D }   // columns of matrix
eigenDecomposition(m: Matrix2x2): EigenResult | null         // may return null for complex eigenvalues

interface EigenResult {
  real: Array<{ value: number; vector: Vector2D }>           // real eigenpairs
  complex: Array<{ valueReal: number; valueImag: number }>   // complex eigenvalue pairs (no visual)
}
```

### Viewport

```ts
interface Viewport {
  originX: number;    // canvas pixel X of world-origin (0,0)
  originY: number;    // canvas pixel Y of world-origin (0,0)
  scale: number;      // pixels per world unit
}

// Transforms
worldToCanvas(v: {x,y}, vp: Viewport): {x:number, y:number}
canvasToWorld(p: {x,y}, vp: Viewport): {x:number, y:number}
```

### RenderState (Read-Only Snapshot)

```ts
interface RenderState {
  vectors: Vector2D[];
  matrices: Matrix2x2[];
  activeMatrixId: string | null;    // which matrix's transformed grid to show
  viewport: Viewport;
  hoveredVectorId: string | null;
  draggingVectorId: string | null;
  computedResults: ComputedResult[];
  canvasWidth: number;
  canvasHeight: number;
}

interface ComputedResult {
  id: string;
  label: string;        // e.g. "a + b"
  vector: { x: number; y: number };
  color: string;
  operationType: 'add' | 'sub' | 'scalarMul';
}

interface NumericResult {
  id: string;
  label: string;        // e.g. "a · b" or "det(A)"
  value: number;
}
```

## Interaction Model

### Pointer Events (Canvas)

| Event       | Action                                                                 |
|-------------|------------------------------------------------------------------------|
| `pointerdown` | Hit-test vector heads (4px radius). If hit → drag mode; else → pan mode. |
| `pointermove` | Drag: update vector coords via `canvasToWorld()`. Pan: shift viewport origin. Schedule redraw via rAF. |
| `pointerup`   | End drag/pan mode.                                                    |
| `wheel`       | Zoom toward cursor. Adjust scale so world point under cursor stays fixed. |

### Sidebar Interactions

- **Editable x/y inputs** — debounced at 150ms; text inputs update vector coordinates directly in state, triggering a single redraw. Non-numeric input shows a brief validation error.
- **+ Add Vector button** — creates a new vector at (0, 0) with an auto-assigned name and color from the palette: `#ff6b6b`, `#4ecdc4`, `#ffd93d`, `#a78bfa`, `#f97316`, `#22d3ee` (cycles after 6 vectors).
- **× Delete button** — removes the vector/matrix and any computed results that reference it.
- **+ Add Matrix button** — creates a new identity matrix with an auto-assigned name and color from a separate palette: `#8b5cf6`, `#06b6d4`, `#f59e0b`, `#10b981`.
- **Matrix 2×2 inputs** — four editable numeric fields (a, b, c, d) with 150ms debounce. Changing values updates the transformed grid, basis vectors, and eigenvectors in real-time.
- **Active matrix selector** — when multiple matrices exist, a dropdown or radio button selects which matrix's transformed grid overlay is currently visible on canvas.

### Vector Operations

| Operation        | Input                    | Output                              |
|------------------|--------------------------|-------------------------------------|
| Addition         | Two vectors              | Result vector (tip-to-tail on canvas) |
| Subtraction      | Two vectors              | Result vector (tip-to-tail on canvas) |
| Scalar multiply  | One vector + numeric scalar input field | Result vector (from origin)          |
| Dot product      | Two vectors              | Numeric result in sidebar            |
| Cross product    | Two vectors              | Numeric result in sidebar (z-component) |

Computed result vectors rendered tip-to-tail to show geometric triangle/parallelogram construction.

### Matrix Operations & Visualization

| Feature                | Description                                                        |
|------------------------|--------------------------------------------------------------------|
| Transformed grid       | Semi-transparent overlay showing how the active matrix warps the unit grid. Drawn as a second grid layer with dashed lines in the matrix color at 0.4 opacity. |
| Basis vectors          | Drawn from origin: e1' = (a, c) and e2' = (b, d) in the matrix color, labeled "e1'" and "e2'". |
| Eigenvectors           | Real eigenvectors drawn as dashed arrows from origin, labeled with their eigenvalue (e.g., "λ=2.5"). Complex eigenvalues shown numerically only. |
| Eigenvalues            | Displayed in the matrix card alongside eigenvector info.           |
| Determinant            | Displayed in the matrix card; indicates area scaling factor.       |

## Rendering Details

### Grid System

- **Minor grid** — every 0.5 world units, drawn with thin light lines (`stroke-width: 0.5`, `#eee`).
- **Major grid** — every 1 world unit, drawn with slightly thicker lines (`stroke-width: 1`, `#ddd`).
- Grid is infinite: only visible viewport region is rendered, clipped to canvas bounds.

### Transformed Grid Overlay

- When a matrix is active, draw the transformed unit grid as a semi-transparent overlay.
- Transform each integer grid point (i, j) through the matrix and connect adjacent points with dashed lines in the matrix color at 40% opacity.
- Only render transformed cells that fall within the visible viewport for performance.

### Axes

- Drawn along the origin (world x=0 and y=0) as thicker lines (`stroke-width: 1.5`, `#999`).
- Integer tick marks at every major grid intersection on both axes.
- Number labels offset from ticks, font size 10px, color `#888`. Origin labeled "0" in bold.

### Vectors

- **Shaft** — line from origin to (x, y) with `stroke-width: 2.5` and arrowhead marker.
- **Arrowhead** — SVG-style triangular marker matching vector color.
- **Drag ring** — unfilled circle at vector head, radius 4px, stroke width 1.5, semi-transparent. Only interactive target for dragging (hit-test radius also 4px).

### Eigenvectors & Basis Vectors

- **Basis vectors** — solid lines from origin to e1' and e2', drawn in matrix color with `stroke-width: 2`, labeled "e1'" / "e2'" near the head.
- **Eigenvectors** — dashed lines from origin along eigenvector direction, drawn in a contrasting shade of the matrix color with `stroke-width: 1.5`, labeled with "λ=value" near the head.

### Tooltips

- Rendered on canvas near the hovered vector head.
- Shows: vector name + coordinates (e.g., `a⃗ = (3.0, 4.5)`), magnitude (`|a⃗| = 5.32`), angle (`θ = 56.3°`).

## Error Handling & Edge Cases

- **Zero vector** — magnitude and angle return 0; normalize returns the zero vector unchanged (no-op).
- **Complex eigenvalues** — when a matrix has complex eigenvalues, display them numerically in the sidebar as "λ = a ± bi" but do not draw eigenvector arrows on canvas.
- **Singular matrix (det=0)** — transformed grid collapses to a line/point; still render what remains. Show "det = 0 (singular)" in the matrix card.
- **Zoom clamping** — scale bounded between `1` px/unit (zoomed out) and `5000` px/unit (zoomed in) to prevent floating-point rendering artifacts.
- **Canvas resize** — `ResizeObserver` on canvas container updates device pixel ratio-aware dimensions and triggers immediate redraw.
- **Stale closures** — render loop reads from a `useRef` synced with React state, preventing stale closure bugs during rapid pointer events.

## Design Decisions (Confirmed)

| Decision                    | Choice                                    | Reason                              |
|-----------------------------|-------------------------------------------|-------------------------------------|
| Architecture                | Layered renderer + pure math engine       | Clean 2D→3D path, testable in isolation |
| Vector head movement        | Free movement with decimal precision      | Most flexible for exploration       |
| Sidebar x/y inputs          | Editable                                  | Precise coordinate entry            |
| Result vector rendering     | Tip-to-tail                               | Educational geometric construction  |
| Grid                        | Unified axes + grid, infinite pan/zoom    | Single coherent coordinate system   |
| Canvas technology           | HTML5 Canvas 2D                           | Performance at high zoom, no heavy deps |
| Drag hit-test radius        | 4px                                       | Precise interaction without being too grabby |
| Matrix visualization        | Transformed grid overlay + basis/eigen    | Shows linear transformation intuitively |

## Future: 3D Transition Path

When extending to 3D:
1. Add `Vector3D` class alongside `Vector2D` in the math engine (no changes needed — zero coupling).
2. Add `Matrix3x3` with eigen decomposition for 3×3 matrices.
3. Replace `layers.ts` Canvas 2D renderer with a WebGL/Three.js renderer that consumes the same `RenderState` abstraction.
4. Add a third axis to the viewport transform; grid becomes a ground plane + wall planes.
5. Sidebar and operations panel remain unchanged — they only depend on the data types, not rendering.
