# Span — High-Performance Linear Algebra Visualizer

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![Three.js](https://img.shields.io/badge/Three.js-r170-green)

**Span** is a premium, interactive mathematical tool designed to make linear algebra intuitive. It provides a real-time, hardware-accelerated environment for exploring vectors, matrices, transformations, and complex decompositions in both 2D and 3D.

---

## ✨ Key Features

### 🔭 Advanced Visualizations

- **Dual-Engine Rendering:** Seamlessly switch between a high-performance 2D Canvas engine and a dynamic 3D Three.js environment.
- **Infinite Adaptive Grids:** Smooth pan-and-zoom grids with intelligent sub-division fading and dynamic tick labeling.
- **Linear Transformations:** Visualize how matrices warp space. See the transformed grid, basis vectors ($\hat{i}$, $\hat{j}$, $\hat{k}$), and determinant volumes change in real-time.

### 📐 Mathematical Power

- **Decompositions:** Real-time computation of **Eigenvalues/Eigenvectors**, **SVD (Singular Value Decomposition)**, and **Gram-Schmidt Orthonormalization**.
- **Vector Operations:** Interactive addition, subtraction, dot products, and cross products.
- **Geometric Properties:** Visualize the Kernel (null space), Image (column space), and span shading.

### 🎮 Immersive UX

- **Interactive Handles:** Drag vector heads directly on the canvas with smart constraints.
- **Constraint Locking:** Lock magnitude, angle, or specific coordinates while interacting with vectors.
- **Glassmorphism UI:** A sleek, modern interface with backdrop blurs, refined micro-interactions, and full Dark/Light mode support.

---

## 🛠 Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router)
- **Language:** TypeScript
- **Rendering:** Three.js (3D) & HTML5 Canvas2D (2D)
- **Styling:** Tailwind CSS 4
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
   git clone https://github.com/your-username/span.git
   cd span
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
├── app/                    # Next.js App Router configuration
├── components/             # React components (UI & Layout)
│   ├── Sidebar/            # Control panels & property cards
│   ├── TopBar/             # Mode toggles & global controls
│   ├── CanvasRenderer.tsx  # Core 2D Canvas engine
│   └── ThreeRenderer.tsx   # Core 3D Three.js engine
├── features/               # Advanced math visualizer modules
├── lib/
│   ├── math/               # 2x2, 3x3 matrix & vector libraries
│   ├── renderer/           # Render layers & scene management
│   └── ThemeContext.tsx    # Dynamic styling & theme management
└── types/                  # Shared TypeScript interfaces
```

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 🤝 Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
