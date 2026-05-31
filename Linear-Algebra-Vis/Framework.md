#structure

**Languages used**

1. **TypeScript (TSX/TS):** The core of the application. It handles everything from the React UI and state management to the complex linear algebra math library (SVD, Gram-Schmidt, etc.).
2. **GLSL (Graphics Library Shading Language):** Used for high-performance WebGL shaders. These are embedded in TypeScript files (like `gridShader.ts`) to render the infinite grid system efficiently.
3. **CSS:** Used for global styling and design tokens (neon orange/purple accents, glass morphism effects).
4. **JavaScript (MJS/JS):** Found in configuration files for build tools like ESLint, Jest, and PostCSS.
5. **Markdown:** Used for technical documentation and project frameworks.

---

## High-Level Architecture

The system follows a **Centralized State, Modular Execution** pattern. React manages the high-level application state, while specialized rendering engines (Canvas2D and Three.js) handle the heavy lifting of the visual output.

```mermaid
graph TD
    subgraph State_Management ["State Management (The Brain)"]
        VV["VectorVisualizer.tsx (Root State)"]
        TC["ThemeContext.tsx"]
        PS["PerformanceSettings.ts"]
    end

    subgraph UI_Components ["UI & Controls"]
        SB["Sidebar.tsx"]
        OP["OperationsPanel.tsx"]
        VC["Vector/Matrix Cards"]
        TB["TopBar.tsx"]
    end

    subgraph Math_Engine ["Mathematical Core (The Logic)"]
        ML["lib/math/"]
        SVD["svd.ts"]
        GS["gram-schmidt.ts"]
        LS["least-squares.ts"]
    end

    subgraph Rendering_Engines ["Rendering Engines (The Eyes)"]
        CR["CanvasRenderer (2D)"]
        TR["ThreeRenderer (3D)"]
        GR["GridRenderer (WebGL)"]
        LY["layers.ts (2D Layers)"]
        SO["scene-objects.ts (3D Objects)"]
    end

    subgraph Modular_Features ["Feature System (The Tools)"]
        FV["features/visualizers/"]
        KI["KernelImage.ts"]
        SS["SpanShading.ts"]
        DG["DeterminantGeometry.ts"]
    end

    VV --> SB
    VV --> CR
    VV --> TR
    SB --> OP
    OP --> ML
    CR --> LY
    TR --> SO
    LY --> FV
    SO --> FV
    VV --> PS
```

---

## 1. The Brain: Centralized State (`VectorVisualizer.tsx`)

Everything flows from the `VectorVisualizer` component. It acts as the "Single Source of Truth" for:

- **Data Collections:** Arrays of `Vector2D/3D`, `Matrix2x2/3x3`, and `ComputedResults`.
- **Render Mode:** Switching between `2d` and `3d` and handling the projection of data between spaces.
- **Feature Toggles:** `visualizerStates` manages which mathematical overlays (SVD, Kernel, etc.) are active.
- **Persistence:** Coordinates with `ShareUrl.ts` to sync state to the URL.

---

## 2. The Logic: Mathematical Core (`src/lib/math/`)

A pure TypeScript math library that operates independently of the UI.

- **Primitives:** Specialized types for 2x2 and 3x3 matrices to ensure high-performance calculation without the overhead of generic N-dimensional libraries.
- **Algorithms:** Implementation of SVD, Eigen-decomposition, Gram-Schmidt orthonormalization, and Least Squares regression.
- **Viewport Logic:** Handles "World-to-Canvas" transformations, ensuring that zooming and panning are mathematically consistent across both 2D and 3D engines.

---

## 3. The Eyes: Dual Rendering Pipeline

The codebase abstracts rendering so that the UI doesn't care how a vector is drawn, only that it _is_ drawn.

### A. 2D Engine (`CanvasRenderer.tsx`)

- **Layered Rendering:** Uses a "painter's algorithm" approach in `layers.ts` where the grid, axes, visualizers, and vectors are drawn in a specific order.
- **WebGL Grid:** Utilizes `GridRenderer.ts` (a custom WebGL implementation) to render high-performance infinite grids that remain sharp at any zoom level.

### B. 3D Engine (`ThreeRenderer.tsx`)

- **Scene Management:** Uses `threejs-scene-manager.ts` to handle the lifecycle of the Three.js scene (disposing of objects, managing the camera, and raycasting).
- **Reactive Objects:** `threejs-scene-objects.ts` translates the mathematical state into 3D primitives (ArrowHelpers, Parallelepipeds for determinants, etc.) in a reactive loop.

---

## 4. The Tools: Modular Visualizers (`src/features/visualizers/`)

Visualizers are implemented as discrete "Features." This allows for adding new mathematical concepts without touching the core rendering logic.

- **Interface:** Most visualizers take a `Matrix` or a set of `Vectors` as input and output geometric coordinates or Three.js meshes.
- **Performance Aware:** Integrated with `performance.ts` to provide "high-tier" warnings for GPU-intensive features (like 3D transparency sorting in Span Shading).

---

## 5. Infrastructure & Utilities

- **URL Persistence:** State is encoded into a Base64/Compressed string in the URL, allowing for collaborative "snapshots."
- **Performance Monitor:** A real-time `FPSMonitor` that dynamically adjusts the level of detail (LOD) or shows warnings when the system detects lag.
- **Theme Engine:** `ThemeContext.tsx` provides a centralized design system, ensuring that colors and neon effects remain consistent across both 2D and 3D modes.
