---
aliases:
  - vector2d.ts
tags:
  - blueprint
  - math
  - core
  - linear-algebra
  - vector
  - 2d
  - Done
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[vector3d.ts]]'
tests: []
tested_by: []
---

# 📐 Vector 2D Core

**Path:** `src/lib/math/vector2d.ts`  
**Role:** 2D spatial vector mathematics and properties.  
**🧠 Core Mathematical Logic:** Implements $\mathbb{R}^2$ geometric and algebraic properties: vector arithmetic (addition/subtraction), scalar scaling, metrics (L2 norm and angle representation), and orthogonal relationship evaluation (dot and 2D cross products).

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is fundamental Euclidean geometry and vector calculus, acting as the foundational data layer for all spatial logic.

1. **Magnitude (L2 Norm):**
   $$\|v\|_2 = \sqrt{x^2 + y^2}$$
2. **Angle mapping:**
   $$\theta = \text{atan2}(y, x) \times \frac{180}{\pi} \pmod{360^\circ}$$
3. **Dot Product (Inner Product):**
   $$\vec{a} \cdot \vec{b} = a_x b_x + a_y b_y$$
4. **2D Cross Product (Wedge Product Scalar):**
   $$\vec{a} \times \vec{b} = a_x b_y - a_y b_x = \|\vec{a}\| \|\vec{b}\| \sin(\theta)$$

---

## Block 1: Metrics & Angular Evaluation

### The Logic

```typescript
export function magnitude(v: Vec2): number {
  if (v.x === 0 && v.y === 0) return 0;
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

export function angleDeg(v: Vec2): number {
  let deg = (Math.atan2(v.y, v.x) * 180) / PI;
  if (deg < 0) deg += 360;
  return deg;
}
```

_Code Annotations:_ `magnitude` includes an explicit zero-check early return. `angleDeg` normalizes standard negative radians into positive continuous $0 \to 360$ degree space.

### The Math Connection

This translates Cartesian $(x,y)$ space into implicit Polar $(r, \theta)$ space. The 2D magnitude acts as the exact hypotenuse calculation, while `Math.atan2` securely resolves the correct geometrical quadrant avoiding the division-by-zero risk of standard `Math.atan(y/x)`.

### The 'Why'

**Cycle saving and hardware interrupts:** The explicit `v.x === 0 && v.y === 0` short-circuit in magnitude avoids triggering the computationally heavy FPU (Floating Point Unit) square-root operation (`Math.sqrt`) entirely if the vector represents the origin, which happens frequently in initialized spatial states.

`triple equal ===` sign represents strictly equality operator. While == can lead to unpredictable results by trying to convert different types. The triple equal sign ensures that both the value and type are exactly the same. Basically, it is used for precision.

**`atan2` vs `atan`:** A standard arctangent (`atan`) only knows the ratio of $y/x$, so it can't tell the difference between a vector pointing "Up-Right" and one pointing "Down-Left." `atan2` takes both $y$ and $x$ separately, allowing it to determine exactly which of the four quadrants the vector is in.

---

## Block 2: Vector Arithmetic & Product Scalars

### The Logic

```typescript
export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}
```

_Code Annotations:_ Operations are isolated, pure scalar returns mapping two `Vec2` properties directly to a single `number`.

### The Math Connection

- The **dot product** determines parallel projection and orthogonal states (if $0$, vectors are perpendicular).
- The **cross product** calculates the signed determinant of the $2 \times 2$ matrix formed by $[\vec{a}, \vec{b}]$, yielding the parallelogram area and determining clockwise/counter-clockwise orientation.

### The 'Why'

**Pipeline memory constraints:** Instead of building generalized $N$-dimensional dot products that require arrays and `.reduce()`, these strictly 2D implementations exist to never allocate memory on the heap. They map input registers directly to output registers.

---

## Block 3: Normalization

### The Logic

```typescript
export function normalize(v: Vec2): Vec2 {
  const m = magnitude(v);
  if (m === 0) return { x: 0, y: 0 };
  return { x: v.x / m, y: v.y / m };
}
```

_Code Annotations:_ Calculates the magnitude stringently, checks for zero-magnitude (origin), and divides each dimension by the scalar `m`.

### The Math Connection

Calculates the unit vector $\hat{v} = \frac{\vec{v}}{\|\vec{v}\|}$.

### The 'Why'

**Rendering stability:** Creating a unit vector out of a zero vector mathematically yields `NaN`. By hard-checking `m === 0` and returning the zero vector explicitly, it protects the wider UI rendering engine from consuming `NaN` coordinates and crashing the Three.js/Canvas pipelines.

---

## Block 4: Basic Vector Arithmetic

### The Logic

```typescript
export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scalarMul(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}
```

_Code Annotations:_ Direct component-wise operations for addition, subtraction, and scaling.

### The Math Connection

Implements standard vector addition $\vec{a} + \vec{b}$, subtraction $\vec{a} - \vec{b}$, and scalar multiplication $c \vec{v}$. These define the vector space algebraic operations.

### The 'Why'

**Immutability and Composability:** Instead of modifying the vectors in-place, these functions strictly return new object instances. This guarantees that vector properties aren't accidentally mutated in complex visualization rendering chains.

---

## ⚠️ Edge Cases & Stability Concerns

- **Zero-Vectors (`0, 0`):** $\vec{0}$ does not have a defined mathematical direction. `normalize` deliberately returns $\{x: 0, y: 0\}$ instead of throwing an error, choosing continuity over rigorous undefined-state exceptions.
- **Subnormal Floats:** If a vector is extremely tiny ($10^{-308}$), scaling or squaring properties inside `magnitude` could cause underflow to `0`, resulting in a division by zero upon normalization.
- **`atan2` Limits:** `angleDeg` treats $\vec{0}$ as having an angle of $0^\circ$ implicitly because `Math.atan2(0, 0)` returns `0`. This is geometrically ambiguous but structurally necessary for the engine.
