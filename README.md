# Vector Visualizer 2D/3D

Interactive linear algebra visualizer for exploring vectors, matrices, eigenvalues/eigenvectors, and vector operations in both 2D and 3D.

## Features

- **2D Canvas Mode** — Infinite pan-and-zoom grid with numbered axes, vector arrows, matrix-transformed grids, basis vectors, and eigenvector visualization
- **3D Three.js Mode** — Dynamic infinite grid planes (XY, XZ, YZ), grey axis lines with adaptive numbered tick labels, orbit camera controls
- **Vector Operations** — Addition, subtraction, dot product, cross product, scalar multiplication
- **Matrix Analysis** — Determinant, eigenvalues, eigenvectors displayed in real-time on the canvas and sidebar

## Tech Stack

| Layer        | Technology                               |
| ------------ | ---------------------------------------- |
| Framework    | Next.js 16 (App Router)                  |
| UI           | React 19 + Tailwind CSS 4                |
| 2D Rendering | HTML Canvas API with dirty-flag rAF loop |
| 3D Rendering | Three.js with OrbitControls              |
| Icons        | Lucide React                             |

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```text
src/
├── app/                    # Next.js App Router pages
├── components/
│   ├── CanvasRenderer.tsx  # 2D canvas renderer (grid, axes, vectors, eigenvectors)
│   ├── ThreeRenderer.tsx   # 3D Three.js renderer with orbit controls
│   └── Sidebar/            # Vector/matrix cards, operations panel, zoom controls
├── lib/
│   ├── math/               # Matrix3x3, Vector3D math utilities
│   └── renderer/           # Render layers, Three.js scene management
└── types/index.ts          # Shared TypeScript types
```

## Deploy on Vercel

The easiest way to deploy is using the [Vercel Platform](https://vercel.com/new).

For GitHub Actions CI/CD, ensure these secrets are set in your repository:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`
