# 2D Vector & Matrix Visualizer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Desmos-inspired 2D vector and matrix visualizer with infinite pan/zoom grid, draggable vectors, editable coordinates, vector operations, matrix transformations, eigenvectors/eigenvalues, and basis vectors.

**Architecture:** Layered Canvas 2D renderer + pure TypeScript math engine. React state drives canvas via `requestAnimationFrame`. Math engine has zero DOM dependencies.

**Tech Stack:** Next.js App Router, TypeScript (strict), Tailwind CSS, HTML5 Canvas 2D, Lucide-React icons

---

### Task 1: Scaffold Next.js Project

**Files to create:** `package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`

- [ ] **Step 1:** Run `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-import-alias --use-npm`
- [ ] **Step 2:** Run `npm install lucide-react`
- [ ] **Step 3:** Write `src/app/layout.tsx` — dark theme root, `bg-[#161625]`, `h-screen overflow-hidden`
- [ ] **Step 4:** Update `src/app/globals.css` — add `canvas { touch-action: none; user-select: none; }`
- [ ] **Step 5:** Verify with `npm run build` — expected: success
- [ ] **Step 6:** Commit: `"chore: scaffold Next.js project with TypeScript and Tailwind"`

---

### Task 2: Define Core Types

**Files to create:** `src/types/index.ts`

- [ ] **Step 1:** Write all interfaces: `Vector2D`, `Matrix2x2`, `Viewport`, `ComputedResult`, `NumericResult`, `EigenPair`, `ComplexEigenPair`, `EigenResult`
- [ ] **Step 2:** Export constants: `VECTOR_COLORS = ['#ff6b6b','#4ecdc4','#ffd93d','#a78bfa','#f97316','#22d3ee']`, `MATRIX_COLORS = ['#8b5cf6','#06b6d4','#f59e0b','#10b981']`
- [ ] **Step 3:** Export helpers: `nextVectorName(index)` cycles a-h, `nextMatrixName(index)` cycles A-D
- [ ] **Step 4:** Verify with `npx tsc --noEmit` — expected: no errors
- [ ] **Step 5:** Commit: `"feat: define core types"`

---

### Task 3: Pure Math Engine — Vector2D Operations

**Files to create:** `src/lib/math/vector2d.ts`

- [ ] **Step 1:** Implement pure functions (no imports from React/Canvas):
  - `magnitude(v)` → `sqrt(x² + y²)`, returns 0 for zero vector
  - `angleDeg(v)` → `atan2(y,x)` in degrees, normalized to [0, 360)
  - `add(a, b)` → `{x: a.x+b.x, y: a.y+b.y}`
  - `sub(a, b)` → `{x: a.x-b.x, y: a.y-b.y}`
  - `scalarMul(v, s)` → `{x: v.x*s, y: v.y*s}`
  - `dot(a, b)` → `a.x*b.x + a.y*b.y`
  - `cross(a, b)` → `a.x*b.y - a.y*b.x` (z-component)
  - `normalize(v)` → unit vector, returns `{0,0}` for zero vector
- [ ] **Step 2:** All functions accept `Pick<Vector2D, 'x' | 'y'>` or `{x: number, y: number}` — maximum composability
- [ ] **Step 3:** Verify with `npx tsc --noEmit`
- [ ] **Step 4:** Commit: `"feat: implement vector math engine"`

---

### Task 4: Pure Math Engine — Matrix2x2 Operations

**Files to create:** `src/lib/math/matrix2x2.ts`

- [ ] **Step 1:** Implement pure functions:
  - `determinant(m)` → `a*d - b*c`
  - `basisVectors(m)` → `{ e1: {x:a, y:c}, e2: {x:b, y:d} }` (columns)
  - `transformPoint(m, p)` → `{ x: a*p.x + b*p.y, y: c*p.x + d*p.y }`
  - `identityMatrix()` → `{a:1, b:0, c:0, d:1}`
- [ ] **Step 2:** Implement `eigenDecomposition(m)`:
  - Compute `trace = a+d`, `det = determinant(m)`, `discriminant = trace² - 4*det`
  - If discriminant ≥ 0: compute real eigenvalues λ₁, λ₂ and their eigenvectors via `(A - λI)v = 0`. Return `{ real: [...], complex: [] }`
  - If discriminant < 0: return `{ real: [], complex: [{valueReal: trace/2, valueImag: sqrt(-disc)/2}] }`
  - Handle degenerate cases (identity matrix, zero matrix) — eigenvectors are any basis
- [ ] **Step 3:** Verify with `npx tsc --noEmit`
- [ ] **Step 4:** Commit: `"feat: implement matrix math engine"`

---

### Task 5: Viewport & Coordinate Transforms

**Files to create:** `src/lib/math/viewport.ts`

- [ ] **Step 1:** Implement:
  - Constants: `MIN_SCALE = 1`, `MAX_SCALE = 5000`
  - `createViewport(w, h)` → center origin, scale 60px/unit
  - `worldToCanvas(point, vp)` → `{ x: originX + point.x*scale, y: originY - point.y*scale }` (Y flipped)
  - `canvasToWorld(point, vp)` → inverse transform
  - `zoomToward(vp, factor, cx, cy)` → clamp scale, keep world point under cursor fixed
  - `resetViewport(w, h)` → same as createViewport
- [ ] **Step 2:** Verify with `npx tsc --noEmit`
- [ ] **Step 3:** Commit: `"feat: implement viewport transforms"`

---

### Task 6: Renderer Types & Layer Functions

**Files to create:** `src/lib/renderer/types.ts`, `src/lib/renderer/layers.ts`

- [ ] **Step 1:** Write `types.ts`:
  - `RenderState` interface: vectors, matrices, activeMatrixId, viewport, hoveredVectorId, draggingVectorId, computedResults, canvasWidth, canvasHeight
  - `type DrawLayer = (ctx: CanvasRenderingContext2D, state: RenderState) => void`

- [ ] **Step 2:** Write `layers.ts` — export these draw functions:

  **drawGrid** — infinite grid clipped to viewport bounds:
  - Minor grid every 0.5 units (`#eee`, width 0.5), skip integer positions
  - Major grid every 1 unit (`#ddd`, width 1)
  - Compute visible world range from viewport, only draw lines in view

  **drawAxes** — x/y axes with numbered ticks:
  - Draw along world x=0 and y=0 (`#999`, width 1.5)
  - Tick marks at every integer intersection (6px long)
  - Number labels offset from ticks, font 10px `#888`
  - Origin labeled "0" in bold

  **drawTransformedGrid** — semi-transparent overlay when matrix active:
  - Find active matrix by id; skip if none
  - Transform each integer grid point through matrix
  - Connect adjacent transformed points with dashed lines (`matrix.color + '66'` for ~40% opacity)
  - Only render cells within visible viewport ±1 buffer

  **drawBasisVectors** — e1', e2' from origin:
  - Get basis vectors (columns of matrix)
  - Draw as arrows in `#22c55e` (e1') and `#3b82f6` (e2')
  - Label near arrowhead

  **drawEigenvectors** — dashed arrows for real eigenpairs:
  - Compute eigen decomposition of active matrix
  - For each real eigenvector: normalize direction, scale to ~2 units, draw as dashed arrow in `matrix.color + 'aa'`
  - Label with `λ=value.toFixed(2)` near head
  - Skip complex eigenvalues (no visual)

  **drawVectors** — user vectors + computed results:
  - Draw shaft from origin to vector head with arrowhead
  - Drag ring at head: radius 4px, stroke width 1.5, opacity varies by hover/drag state
  - Computed result vectors drawn semi-transparent (`color + 'aa'`)

  **drawTooltips** — hover info box:
  - Show on hovered vector only
  - Three lines: coordinates, magnitude, angle
  - Dark background box with vector color border, rounded corners
  - Auto-position to stay on screen

- [ ] **Step 3:** Helper functions in same file (not exported):
  - `drawArrow(ctx, fromX, fromY, to, color, label?)` — shaft + triangular arrowhead + optional text label
  - `roundRect(ctx, x, y, w, h, radius)` — rounded rectangle path

- [ ] **Step 4:** Verify with `npx tsc --noEmit`
- [ ] **Step 5:** Commit: `"feat: implement canvas render layers"`

---

### Task 7: CanvasRenderer Component

**Files to create:** `src/components/CanvasRenderer.tsx`

- [ ] **Step 1:** Create component with props: `vectors`, `matrices`, `activeMatrixId`, `viewport`, `computedResults`, `onPointerInteraction`, `onHoverChange`

- [ ] **Step 2:** Canvas setup:
  - Use `useRef<HTMLCanvasElement>` and `useRef<Viewport>` for current viewport
  - `useEffect` with `ResizeObserver` on container div — set canvas width/height to `containerRect * devicePixelRatio`, CSS size to container rect
  - Build `RenderState` from props + canvas dimensions

- [ ] **Step 3:** Render loop:
  - `useRef<number>` for rAF handle, `useRef<boolean>` dirty flag
  - `markDirty()` sets flag and requests rAF
  - rAF callback: clear flag, get 2D context, scale by dpr, call all draw layers in order, reset transform
  - Call `markDirty()` from `useEffect` when any prop ref changes

- [ ] **Step 4:** Pointer handling:
  - Get canvas-relative coordinates via `canvas.getBoundingClientRect()`
  - `onPointerDown`: hit-test vector heads (distance ≤ 4px in canvas space). Set dragging state or pan start. Call `onPointerInteraction`.
  - `onPointerMove`: if dragging → convert to world coords, call `onPointerInteraction` with new vector position. If panning → shift viewport origin by delta pixels. Mark dirty.
  - `onPointerUp`: clear drag/pan state
  - `onWheel`: compute zoom factor from delta (1.1x per notch), call `zoomToward`, update viewport via callback

- [ ] **Step 5:** Hover detection:
  - On pointer move, check distance to each vector head in canvas space
  - If within 4px → set hoveredVectorId; else clear
  - Call `onHoverChange` with result

- [ ] **Step 6:** Cursor styling:
  - `cursor: grabbing` when panning, `cursor: grab` default, `cursor: pointer` when over vector head

- [ ] **Step 7:** Verify with `npm run build`
- [ ] **Step 8:** Commit: `"feat: implement CanvasRenderer with pointer handling"`

---

### Task 8: Sidebar — VectorCard Component

**Files to create:** `src/components/Sidebar/VectorCard.tsx`

- [ ] **Step 1:** Props: `vector`, `onDelete`, `onUpdate`, `isHovered`

- [ ] **Step 2:** Layout:
  - Card with left border in vector color, dark background (`bg-[#252545]`)
  - Header: vector name (bold, colored) + delete button (× icon from Lucide)
  - Two input fields for x and y coordinates, debounced at 150ms using `useRef` timer
  - Info row: magnitude (`|v⃗| = X.XX`) and angle (`θ = XX.X°`) computed inline

- [ ] **Step 3:** Input behavior:
  - Parse on change; if non-numeric, show brief red border (clear on focus loss)
  - Debounce: set timer on input, call `onUpdate` after 150ms of no typing
  - Format displayed values to 2 decimal places

- [ ] **Step 4:** Verify with `npm run build`
- [ ] **Step 5:** Commit: `"feat: implement VectorCard component"`

---

### Task 9: Sidebar — MatrixCard Component

**Files to create:** `src/components/Sidebar/MatrixCard.tsx`

- [ ] **Step 1:** Props: `matrix`, `onDelete`, `onUpdate`, `isActive`, `onToggleActive`

- [ ] **Step 2:** Layout:
  - Card with left border in matrix color, dark background
  - Header: matrix name (bold, colored) + active toggle checkbox + delete button
  - 2×2 grid of numeric inputs for a, b, c, d values (debounced 150ms)

- [ ] **Step 3:** Computed info display:
  - Determinant: `det = X.XX` — if zero, show "(singular)" in amber
  - Eigenvalues: iterate real eigenpairs, show `λ₁ = X.XX`, `λ₂ = X.XX`. For complex, show `λ = a ± bi`
  - Basis vectors: `e1' = (a, c)`, `e2' = (b, d)`

- [ ] **Step 4:** Input behavior same as VectorCard — debounce, validation, format to 2 decimals

- [ ] **Step 5:** Verify with `npm run build`
- [ ] **Step 6:** Commit: `"feat: implement MatrixCard component"`

---

### Task 10: Sidebar — OperationsPanel Component

**Files to create:** `src/components/Sidebar/OperationsPanel.tsx`

- [ ] **Step 1:** Props: `vectors`, `computedResults`, `numericResults`, `onAddOperation`, `onClearResult`

- [ ] **Step 2:** Vector operations section:
  - Two dropdowns to select vectors from the list (disabled if < 2 vectors)
  - Operation buttons row: Add (+), Subtract (−), Dot (·), Cross (×)
  - Scalar multiply: one vector dropdown + numeric input for scalar, Apply button

- [ ] **Step 3:** Results display:
  - Computed result vectors shown as colored chips with label and clear button
  - Numeric results shown below with label and value to 2 decimal places

- [ ] **Step 4:** Verify with `npm run build`
- [ ] **Step 5:** Commit: `"feat: implement OperationsPanel component"`

---

### Task 11: Sidebar — ZoomControls Component

**Files to create:** `src/components/Sidebar/ZoomControls.tsx`

- [ ] **Step 1:** Props: `viewport`, `onZoomIn`, `onZoomOut`, `onReset`

- [ ] **Step 2:** Layout:
  - Label "Zoom:" followed by − button, zoom level display (`scale.toFixed(1) + 'x'`), + button
  - Reset View full-width button below
  - Hint text: "Scroll to zoom • Drag grid to pan"

- [ ] **Step 3:** Verify with `npm run build`
- [ ] **Step 4:** Commit: `"feat: implement ZoomControls component"`

---

### Task 12: Sidebar Container

**Files to create:** `src/components/Sidebar/Sidebar.tsx`

- [ ] **Step 1:** Props: all vectors, matrices, operations state + callbacks for add/delete/update

- [ ] **Step 2:** Tab system:
  - Two tabs at top: "Vectors" and "Matrices" with active indicator
  - Vectors tab: list of VectorCards + "+ Add Vector" button at top
  - Matrices tab: list of MatrixCards + "+ Add Matrix" button at top

- [ ] **Step 3:** Below tabs: OperationsPanel (always visible) and ZoomControls at bottom

- [ ] **Step 4:** Styling: `bg-[#1a1a2e]`, width 260px, full height, right border, scrollable content area

- [ ] **Step 5:** Verify with `npm run build`
- [ ] **Step 6:** Commit: `"feat: implement Sidebar container with tabs"`

---

### Task 13: VectorVisualizer Root Component (State Management)

**Files to create:** `src/components/VectorVisualizer.tsx`
**Files to modify:** `src/app/page.tsx`

- [ ] **Step 1:** State declarations using `useState`:
  - `vectors: Vector2D[]` — start with two default vectors: a⃗=(3,4) red, b⃗=(-2,1) teal
  - `matrices: Matrix2x2[]` — start empty
  - `activeMatrixId: string | null`
  - `viewport: Viewport` — initialized from a default canvas size (updated on mount via ref)
  - `hoveredVectorId: string | null`
  - `draggingVectorId: string | null`
  - `computedResults: ComputedResult[]`
  - `numericResults: NumericResult[]`

- [ ] **Step 2:** Vector CRUD:
  - `addVector()`: create at (0,0), auto-name and color from palette based on current count
  - `deleteVector(id)`: remove vector + any computed results referencing it
  - `updateVector(id, x, y)`: return new immutable vector

- [ ] **Step 3:** Matrix CRUD:
  - `addMatrix()`: create identity matrix, auto-name and color from palette
  - `deleteMatrix(id)`: remove matrix; if active, clear activeMatrixId + computed results
  - `updateMatrix(id, a, b, c, d)`: return new immutable matrix

- [ ] **Step 4:** Viewport updates:
  - `setViewport(vp)` — direct setter for pan/zoom from canvas
  - Zoom in/out callbacks multiply/divide scale by 1.3 via `zoomToward` centered on canvas center
  - Reset viewport callback

- [ ] **Step 5:** Operation handlers:
  - `computeAdd/Sub(v1, v2)`: compute result vector, add to computedResults with blended color
  - `computeDot/Cross(v1, v2)`: compute numeric result, add to numericResults
  - `computeScalarMul(v, scalar)`: compute scaled vector, add to computedResults

- [ ] **Step 6:** Drag handling:
  - `onPointerInteraction`: if dragging a vector, update its coordinates from world coords
  - If panning, update viewport origin

- [ ] **Step 7:** Layout: flex row, Sidebar (260px fixed) + CanvasRenderer (flex-1, full height)

- [ ] **Step 8:** Update `src/app/page.tsx` to render `<VectorVisualizer />`

- [ ] **Step 9:** Verify with `npm run dev` — app should load, show grid, vectors, sidebar
- [ ] **Step 10:** Commit: `"feat: implement VectorVisualizer root component with state management"`

---

### Task 14: Polish & Integration Testing

**Files to modify:** various

- [ ] **Step 1:** Test vector dragging — drag a⃗ head, verify sidebar x/y updates in real-time
- [ ] **Step 2:** Test grid panning — click and drag on empty canvas area, verify origin moves with grid
- [ ] **Step 3:** Test zooming — scroll wheel zooms toward cursor, +/− buttons work, reset works
- [ ] **Step 4:** Test adding/deleting vectors — add reaches color cycle, delete removes from sidebar and canvas
- [ ] **Step 5:** Test vector operations — verify tip-to-tail rendering for add/sub, numeric display for dot/cross
- [ ] **Step 6:** Test matrix workflow:
  - Add a matrix (e.g., [[2,1],[1,3]])
  - Verify transformed grid overlay appears as dashed colored lines
  - Verify basis vectors e1', e2' drawn correctly
  - Verify eigenvectors and eigenvalues displayed
- [ ] **Step 7:** Test complex eigenvalues — use matrix [[0,-1],[1,0]] (rotation), verify complex λ shown numerically only
- [ ] **Step 8:** Test singular matrix — use [[1,2],[2,4]], verify "singular" label and collapsed grid
- [ ] **Step 9:** Test canvas resize — resize browser window, verify grid doesn't distort
- [ ] **Step 10:** Final `npm run build` — expected: success with no errors

- [ ] **Step 11:** Commit: `"fix: polish integration and edge cases"`

---

## Spec Coverage Checklist

| Spec Section | Covered By |
|--------------|------------|
| Vector2D types + operations | Tasks 2, 3 |
| Matrix2x2 types + eigen decomposition | Tasks 2, 4 |
| Viewport transforms | Task 5 |
| Render layers (grid, axes, vectors, tooltips) | Task 6 |
| Transformed grid overlay | Task 6 (drawTransformedGrid) |
| Basis/eigenvector rendering | Task 6 (drawBasisVectors, drawEigenvectors) |
| Canvas pointer handling | Task 7 |
| Sidebar with tabs | Tasks 8-12 |
| Vector CRUD + editable inputs | Tasks 8, 13 |
| Matrix CRUD + editable inputs | Tasks 9, 13 |
| Operations panel | Tasks 10, 13 |
| Zoom controls | Tasks 11, 13 |
| Drag radius 4px | Tasks 6, 7 |
| Color palettes | Task 2 |
| Zero vector / complex eigen / singular matrix edge cases | Tasks 3, 4, 6, Task 14 testing |
| Zoom clamping (1-5000) | Task 5 |
| ResizeObserver for canvas | Task 7 |
| Stale closure prevention via refs | Task 7 |

## Type Consistency Check

- `Vector2D` defined in `types/index.ts`, used consistently as `Pick<Vector2D, 'x'|'y'>` in math functions
- `Matrix2x2` (not Matrix2D) used everywhere in matrix module
- `worldToCanvas` / `canvasToWorld` signatures match between viewport.ts and layers.ts usage
- `RenderState` interface in renderer/types.ts matches spec exactly
