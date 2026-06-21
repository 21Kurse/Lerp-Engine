# Lerp Engine — High-Performance Linear Algebra Visualizer

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-16.2-black)
![Three.js](https://img.shields.io/badge/Three.js-r184-green)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8)

**Lerp Engine** (also known as **Span**) is a premium, interactive mathematical visualization tool designed to make linear algebra intuitive. Built with performance in mind, it provides a real-time, hardware-accelerated environment for exploring vectors, matrices, transformations, and complex decompositions in both 2D and 3D.

---

## ✨ Key Features

### 🔭 Advanced Visualizations

- **Dual-Engine Rendering:** Seamlessly switch between a high-performance 2D Canvas engine and a dynamic 3D Three.js environment.
- **Infinite Adaptive Grids:** Smooth pan-and-zoom grids with intelligent sub-division fading, viewport adaptation, and dynamic tick labeling.
- **Linear Transformations:** Visualize how matrices warp space. Watch transformed grids, basis vectors ($\hat{i}$, $\hat{j}$, $\hat{k}$), and determinant volumes change in real-time.
- **Higher Dimensions & Planes:** Interactive visualization of the 3D complex plane and 4D hyperspace projections.

### 📐 Mathematical Power & Specialized Visualizers

- **Decompositions & Solvers:** Real-time computation of **Eigenvalues/Eigenvectors**, **SVD (Singular Value Decomposition)**, and **Gram-Schmidt Orthonormalization**.
- **Specialized Math Panels:**
  - **SVD Explorer:** Visual breakdown of rotation, scaling, and secondary rotation mappings.
  - **Gram-Schmidt:** Step-by-step vector projections showing how arbitrary spans are orthogonalized.
  - **Kernel & Image:** Interactive visualizations of the null space (kernel) and column space (image).
  - **Least Squares:** Fit lines and curves interactively, visualizing residuals and projection matrices in real-time.
  - **Determinant Geometry:** Graphic rendering of the 2D areas and 3D volumes spanned by matrix columns.
  - **Span Shading:** High-performance rendering of the span of vector subsets (lines, planes).
  - **Complex Plane:** Map complex transformations and roots of unity.

### 🎮 Immersive UX & Interactions

- **Interactive Handles:** Drag vector heads directly on the viewport with smart snapping constraints.
- **Formula Bar & Snap to Math:** Input expressions directly and snap vector heads to integer coordinates, custom grids, or project lines.
- **Presets & Sliders:** Tweak matrices on the fly with sliders or instantly load presets (rotations, shears, projections, reflections).
- **Multi-Vector Selection:** Modify and group multiple vectors simultaneously.
- **Glassmorphism UI:** A sleek, modern design with backdrop blurs, refined micro-interactions, and full dark/light theme coordination.

### 💾 Persistence & Exports

- **Code & LaTeX Generation:** Instantly convert your current vector states/matrices into raw LaTeX formulas or clean JavaScript/Python (NumPy) code.
- **Media Exports:** Download high-resolution PNG or SVG captures of the current canvas.
- **State Sync & Shareable URLs:** Automatically sync configurations with LocalStorage, or copy compressed, shareable URLs containing the complete workspace state.

---

## 🛠 Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, React 19)
- **Language:** TypeScript
- **Rendering:** Three.js (3D) & HTML5 Canvas2D (2D)
- **Styling:** Tailwind CSS v4 & PostCSS
- **Icons:** Lucide React
- **Math Logic:** Custom-built matrix and vector utilities

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.0 or higher
- npm or yarn

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/10Knockout/Demon-Lakha-Vectors.git
   cd Demon-Lakha-Vectors
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

4. **Open the visualizer:**
   Navigate to [http://localhost:3000](http://localhost:3000) to start exploring.

---

## 📂 Project Structure

```text
src/
├── app/                    # Next.js App Router (pages & global styles)
├── canvas/                 # Canvas engine components & effects
│   └── effects/            # High-performance canvas effects
├── components/             # Core UI & visualization layout
│   ├── Sidebar/            # Settings, controls, and property inspectors
│   ├── TopBar/             # Mode triggers and project navigation
│   ├── CanvasRenderer.tsx  # Interactive 2D Canvas viewport
│   ├── ThreeRenderer.tsx   # Hardware-accelerated 3D Viewport
│   └── VectorVisualizer.tsx# Root visualizer coordinator
├── features/               # Specialized math and user feature suites
│   ├── interactions/       # Formula bar, sliders, presets, and snapping
│   ├── persistence/        # Export capabilities (Code, LaTeX, Media, LocalStorage, Share URL)
│   └── visualizers/        # Math visualization logic (SVD, Gram-Schmidt, Span, Null Space, etc.)
├── lib/                    # Engine, mathematical utilities, and contexts
│   ├── engine/             # The core LerpEngine computation & state manager
│   ├── math/               # Hand-crafted 2D/3D matrix, SVD, and linear algebra libraries
│   ├── renderer/           # Render layers, grid systems, and ThreeJS integrations
│   └── ThemeContext.tsx    # Dynamic light/dark styling state
├── settings/               # Performance config and options
├── three/                  # 3D spatial representations (Complex Plane, 4D hyperspace)
└── types/                  # Shared TypeScript interfaces
```

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.
