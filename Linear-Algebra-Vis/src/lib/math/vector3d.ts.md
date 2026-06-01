---
aliases:
  - vector3d.ts
tags:
  - blueprint
  - math
  - core
  - linear-algebra
  - vector
  - 3d
  - Done
type: file
related:
  - '[[matrix3x3.ts]]'
  - '[[vector2d.ts]]'
tests: []
tested_by: []
---

# 📐 Vector 3D Core

**Path:** `src/lib/math/vector3d.ts`  
**Role:** 3D spatial vector mathematics and properties.  
**🧠 Core Mathematical Logic:** Implements $\mathbb{R}^3$ Euclidean geometry and algebraic properties: vector arithmetic, L2 norm metrics, dot/cross products, and spherical coordinate extractions.

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here is fundamental 3D vector calculus.

1. **Magnitude (L2 Norm):**
   $$\|v\|_2 = \sqrt{x^2 + y^2 + z^2}$$
2. **Dot Product:**
   $$\vec{a} \cdot \vec{b} = a_x b_x + a_y b_y + a_z b_z$$
3. **Cross Product (Determinant formulation):**
   $$\vec{a} \times \vec{b} = \det\begin{bmatrix} \hat{i} & \hat{j} & \hat{k} \\ a_x & a_y & a_z \\ b_x & b_y & b_z \end{bmatrix} = \begin{bmatrix} a_y b_z - a_z b_y \\ a_z b_x - a_x b_z \\ a_x b_y - a_y b_x \end{bmatrix}$$
4. **Spherical Coordinate Mapping:**
   $$ \text{Azimuth (yaw)} = \text{atan2}(y, x), \quad \text{Elevation (pitch)} = \text{atan2}(z, \sqrt{x^2 + y^2}) $$

---

## Block 1: The Vector Cross Product

### The Logic

```typescript
export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
```

_Code Annotations:_ Hard-coded algebraic expansion of the $3 \times 3$ determinant minor evaluations.

### The Math Connection

The cross product yields a strictly orthogonal normal vector to the plane spanned by $\vec{a}$ and $\vec{b}$. The length of this resulting vector perfectly equals the area of the parallelogram formed by the two input vectors ($\|\vec{a} \times \vec{b}\| = \|\vec{a}\| \|\vec{b}\| \sin \theta$).

### The 'Why'

**Lighting and Collision Pipelines:** WebGL requires normal vectors to calculate Lambertian lighting and specular highlights on 3D geometries. This unrolled cross-product ensures instantaneous normal generation for procedurally created geometry meshes at runtime.

---

## Block 2: Spherical Angle Extraction

### The Logic

```typescript
export function sphericalAngles(v: Vec3): { azimuth: number; elevation: number } {
  const az = Math.atan2(v.y, v.x) * (180 / Math.PI);
  const el = Math.atan2(v.z, Math.sqrt(v.x * v.x + v.y * v.y)) * (180 / Math.PI);
  return { azimuth: ((az % 360) + 360) % 360, elevation: el };
}
```

_Code Annotations:_

- `Math.sqrt(v.x * v.x + v.y * v.y)` projects the 3D vector onto the 2D $XY$ plane to extract pitch.
- Modulo logic `((az % 360) + 360) % 360` enforces positive degree wrapping.
- Note: JavaScript handles angles in radians so we need to change that.

### The Math Connection

Converts Cartesian $(x,y,z)$ basis directly into spherical physics bounds $(\theta, \phi)$ in degrees.

azimuth `az` is how much we spin the camera left or right - looking from above, we only see x and y axes. So, it applies atan2 to x and y.

elevation `el` is how much we tilt the camera up and down. Once we know the `az` we need to know high the vector is tilting in the air. Therefore, we use the Pythagorean theorem.

### The 'Why'

**Camera Orbital Mechanics:** When a user grabs the scene and rotates it, the camera doesn't manipulate $(x,y,z)$ coordinates directly—it mutates spherical orbit angles. This extraction method allows the math engine to read a pure spatial vector and perfectly align a Three.js OrbitController or an arcball camera to that specific sightline without quaternion gimbal lock.

---

## Block 3: Metrics & Normalization

### The Logic

```typescript
export function magnitude(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function normalize(v: Vec3): Vec3 {
  const m = magnitude(v);
  if (m === 0) return { x: 0, y: 0, z: 0 };
  return { x: v.x / m, y: v.y / m, z: v.z / m };
}
```

_Code Annotations:_ Standard 3D Pythagorean theorem and scaling to unit length. Includes a strict check against `m === 0` to prevent `NaN` division.

### The Math Connection

Calculates the L2 norm $\|\vec{v}\|$ and the unit vector $\hat{v} = \frac{\vec{v}}{\|\vec{v}\|}$.

### The 'Why'

**Stability:** Returning a zero-vector for origin cases ensures that lighting and projection math won't propagate `NaN` errors throughout the rendering engine when vectors are initialized or degenerate.

---

## Block 4: Arithmetic & Inner Products

### The Logic

```typescript
export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scalarMul(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
```

_Code Annotations:_ Direct component-wise transformations mapped straight to output registers.

### The Math Connection

Standard Euclidean space operations: addition $\vec{a} + \vec{b}$, subtraction $\vec{a} - \vec{b}$, scalar multiplication $c\vec{v}$, and the dot product $\vec{a} \cdot \vec{b}$.

### The 'Why'

**Pure Data Pipeline:** By keeping these operations flat, we avoid the overhead of looping structures and maintain strict immutability, which is vital for state management in reactive UI rendering.

---

## ⚠️ Edge Cases & Stability Concerns

- **Gimbal Lock (Poles):** When pointing strictly down the Z-axis ($x=0, y=0$), the azimuth calculation executes `Math.atan2(0, 0)`, returning `0`. The camera technically loses its rotational orientation along the Z-pole.
- **Normalization Failure:** Normalizing a zero-vector strictly returns $\{0,0,0\}$. If downstream operations attempt to map this onto a unit sphere, it will fail invisibly.
- **Cross Product Degeneracy:** $\vec{a} \times \vec{a} = \vec{0}$. If two vectors are perfectly parallel or anti-parallel, generating a plane-normal via the cross product returns a zero-vector, poisoning lighting calculations.
