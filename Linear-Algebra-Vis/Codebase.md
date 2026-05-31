This document provides a comprehensive, high-level technical overview of your **3D & 2D Linear Algebra Visualizer** codebase.

---

# Core Purpose & Features

This application is an interactive educational tool designed to visualize concepts in linear algebra in both 2D and 3D. It allows users to create, manipulate, and animate vectors, matrices, and geometric sub-spaces dynamically.

### Key Visualizer Features

1.  **Dual Rendering Engine**:
    - **2D Mode**: Powered by a custom HTML5 Canvas and WebGL shader setup (`GridRenderer.ts`, custom shaders `gridShader.ts`) for ultra-responsive rendering.
    - **3D Mode**: Powered by **Three.js** using a custom object-creation manager (`threejs-scene-manager.ts`, `threejs-scene-objects.ts`) tuned to a dark aesthetic (`#121212` background, exponential fog `FogExp2`, custom unlit/emissive volumetric cylinder/cone meshes for vectors, and high-resolution anisotropic canvas texture labeling).
2.  **Vector Operations & Algebra**:
    - Supports Vector Addition, Subtraction, and Scalar Multiplication.
    - **Cross Product** calculation and visualization (in 3D).
    - **Matrix-Vector Multiplication** ($M \cdot v$).
    - Interactive snapping to mathematical targets (e.g. orthogonal grids, projection snapping).
3.  **Advanced Mathematical Visualizers**:
    - **SVD Explorer**: Visualizes Singular Value Decomposition ($A = U\Sigma V^T$) showing how a matrix maps a circle/sphere to an ellipse/ellipsoid.
    - **Gram-Schmidt Orthonormalization**: Visually steps through transforming a set of vectors into an orthonormal basis.
    - **Least Squares Viz**: Visualizes projection onto a column space and error optimization.
    - **Determinant Geometry**: Renders the 2D area (parallelogram) or 3D volume (parallelepiped) spanned by mapped basis vectors.
    - **Kernel (Null Space) & Image (Column Space)**: Computes and renders subspaces associated with matrices.
    - **Span Shading**: Highlights the subspace spanned by selected vectors.
    - **Complex Plane**: Complex numbers and conformal mapping visuals.
    - **Eigenvectors & Eigenvalues**: Visually indicates vectors that only scale under transformation.
4.  **Deterministic Easing Animation Engine**:
    - Supports smooth animations for operations (e.g., sliding vector $b$ to $a$'s tip in **Tip-to-Tail**, growing results from the origin, or transforming grids).
    - Uses a **smoothstep** ($t^2 \cdot (3 - 2t)$) easing curve for a slow-start, fast-middle, slow-end timing.
    - A media-like Playback Control Bar allows scrubbing the animation timeline smoothly in real-time, syncing all 2D and 3D objects in-place.
5.  **Formula & Prescription Inputs**:
    - Allows mathematical formulas to define vector relations.
    - Features preset transformations (e.g., Rotation, Shear, Projection, Scaling).
6.  **Sharing & Export Options**:
    - **Share State**: Serializes vector lists, matrix states, and options directly into the URL parameters.
    - **Media Export**: Captured snapshots and SVG/video generation support.
    - **Code & LaTeX Export**: Generates copyable raw code or LaTeX representations of current states.

---

# Architecture & Tech Stack

The visualizer is built using a modern TypeScript framework, dividing computation (state/math) from the rendering pipeline.

```mermaid
graph TD
    App[Next.js App / page.tsx] --> Parent[VectorVisualizer.tsx]
    Parent --> UI[Sidebar & PlaybackBar]
    Parent --> Engine[LerpEngine.ts]
    Parent --> R2D[CanvasRenderer 2D WebGL/Canvas]
    Parent --> R3D[ThreeRenderer 3D Three.js]
    Engine -.-> R2D
    Engine -.-> R3D
    Math[Math Utilities: SVD, Gram-Schmidt, etc.] --> Parent
```

### 1. Framework & UI Layout

- **Next.js (v16.2.4)** & **React (v19.2.4)**: Handles page state, sidebar navigation, options panels, card list items, and standard event bindings.
- **Tailwind CSS (v4) & PostCSS**: Used for the layout panels, typography, cards, and overall system UI.
- **Lucide React**: Vector-based icons.

### 2. Rendering Layers

- **`CanvasRenderer.tsx` (2D)**: Draws the Cartesian grid, vector arrows, projection lines, and labels. The grid is drawn using raw WebGL shaders (`gridShader.ts`) under the hood to preserve high performance when panning/zooming.
- **`ThreeRenderer.tsx` (3D)**: Hosts the Three.js viewport. It tracks meshes, handles pointer raycasting for hover and drag-and-drop vector alterations, and updates objects.
- **`threejs-scene-objects.ts`**: Contains construction logic for volumetric vectors, anisotropic text canvases, basis vectors, 3D grids, and custom geometry (like the SVD ellipsoids or Span planes).

### 3. Custom Animation Engine (`LerpEngine.ts`)

The animation engine keeps memory footprint low by utilizing pre-allocated `Float64Array` buffers rather than instantiating garbage-collected objects.

- It operates state transitions by taking a starting snapshot and ending snapshot of coordinates.
- It provides time interpolation (`getT()` and `setT(t)`) allowing manual timeline scrubbing.
- Includes a slide phase for sliding vectors in addition mode, which maps to the first half of the global progress, and vector growth mapping to the second half.

### 4. Mathematical Library (`src/lib/math/`)

A custom, lightweight linear algebra math suite compiled in pure TypeScript:

- `vector2d.ts` & `vector3d.ts`: Dot products, cross products, normalization, projection.
- `matrix2x2.ts` & `matrix3x3.ts`: Matrix multiplication, determinants, transposition, eigenvalues/eigenvectors, inversion.
- `svd.ts`: Real-time Singular Value Decomposition.
- `gram-schmidt.ts`: Orthonormalization loops.
- `least-squares.ts`: Linear regressions and projection matrices.
- `complex.ts`: Math utility definitions for complex numbers.

---

# Directory Mapping

- **`src/app/`**: Next.js app router entrypoints and global stylesheets.
- **`src/components/`**: React rendering wrappers. Contains `VectorVisualizer.tsx` (central state), `CanvasRenderer.tsx`, `ThreeRenderer.tsx`, and the control panels like `PlaybackBar.tsx` and `ExportBar.tsx`.
- **`src/components/Sidebar/`**: Cards for adding/removing items, editing numerical elements, and triggering presets.
- **`src/lib/engine/`**: Houses `LerpEngine.ts` driving all transition values.
- **`src/lib/math/`**: Core numerical and algebraic computation utility files.
- **`src/lib/renderer/`**: Configuration managers for camera viewpoints, lighting setups, WebGL structures, and Three.js scenes.
- **`src/features/`**: Submodules organizing specific mathematical features (Gram-Schmidt, span shaders, etc.) and utilities for exports (LaTeX, code syntax).
