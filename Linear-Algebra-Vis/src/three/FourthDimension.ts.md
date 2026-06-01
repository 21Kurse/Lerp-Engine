---
aliases:
  - FourthDimension.ts
tags:
  - blueprint
  - threejs
  - 3d
  - visualizer
  - geometry
  - 4d
  - tesseract
  - projection
type: file
related:
  - '[[ComplexPlane3D.ts]]'
  - '[[vector3d.ts]]'
tests: []
tested_by: []
---

# 🧊 Fourth Dimension — 4D→3D→2D Projection Pipeline

**Path:** `src/three/FourthDimension.ts`
**Role:** Visualizes 4D objects (tesseract, hyperplanes) via a two-stage projection pipeline (4D→3D stereographic, 3D→2D perspective), with 6-plane 4D rotation matrices and interactive w-slice cross-sections.

---

## Block 1: 4D Rotation Matrices

### The Logic

`FourthDimension` provides six 4×4 rotation matrix generators: `rotXY(θ)`, `rotXZ(θ)`, `rotXW(θ)`, `rotYZ(θ)`, `rotYW(θ)`, `rotZW(θ)`. Each returns a `Mat4` (flat `number[16]` array, column-major for Three.js). The "W" rotations (`rotXW`, `rotYW`, `rotZW`) are unique to 4D — they rotate the w-axis against a spatial axis, producing transformations with no 3D analog.

```typescript
project4Dto3D(point: Vector4D): Vector3D {
  const { distance4D, perspective } = this.config;
  if (!perspective) {
    return { x: point.x, y: point.y, z: point.z };
  }
  const wFactor = 1 / (distance4D + point.w);
  return {
    x: point.x * wFactor * distance4D,
    y: point.y * wFactor * distance4D,
    z: point.z * wFactor * distance4D,
  };
}

project3Dto2D(point: Vector3D): ProjectedPoint {
  const { distance3D, perspective, scale2D, centerX, centerY } = this.config;
  if (!perspective) {
    return { x: point.x * scale2D + centerX, y: point.y * scale2D + centerY, z: point.z, scale: 1 };
  }
  const zFactor = 1 / (distance3D + point.z);
  return {
    x: point.x * zFactor * distance3D * scale2D + centerX,
    y: point.y * zFactor * distance3D * scale2D + centerY,
    z: point.z,
    scale: zFactor * distance3D,
  };
}

project4Dto2D(point: Vector4D): ProjectedPoint & { original: Vector4D } {
  const point3D = this.project4Dto3D(point);
  const point2D = this.project3Dto2D(point3D);
  return { ...point2D, original: point };
}
```

_Code Annotations:_

- `project4Dto3D` applies stereographic scaling `d/(d+w)` to each spatial coordinate; orthographic mode simply drops the w component.
- `project3Dto2D` applies a second perspective division `d/(d+z)` and then offsets/scales to canvas coordinates; the returned `scale` field encodes depth for size-cue rendering.
- `project4Dto2D` chains both stages, preserving the original 4D vertex for downstream lookups.

### The Math Connection

In 4D, there are $\binom{4}{2} = 6$ independent rotation planes (vs. $\binom{3}{2} = 3$ in 3D). The six planes are: $XY$, $XZ$, $XW$, $YZ$, $YW$, $ZW$. W-rotations are isoclinic — they rotate two orthogonal planes by the same angle, a phenomenon impossible in 3D where every rotation has a unique fixed axis.

### The 'Why'

**Flat `number[16]` for Three.js:** Three.js `Matrix4.elements` uses column-major flat arrays. Returning `number[16]` directly avoids a conversion step when constructing `THREE.Matrix4`.

---

## Block 2: Tesseract Wireframe & Projection

### The Logic

`createTesseract()` generates the 16 vertices of a unit hypercube at all $(\pm 1, \pm 1, \pm 1, \pm 1)$ and the 32 edges connecting vertices that differ in exactly one coordinate. `project4Dto3D(vertex4D, wCamera)` applies stereographic projection: $(x, y, z, w) \mapsto \frac{d}{d - w}(x, y, z)$ where $d$ is the projection distance. The resulting 3D points feed into Three.js `BufferGeometry` line segments.

```typescript
rotate4D(point: Vector4D, rotations?: Rotation4D[]): Vector4D {
  const rots = rotations || this.rotations;
  if (rots.length === 0) return point;
  let { x, y, z, w } = point;

  for (const rotation of rots) {
    const cos = Math.cos(rotation.angle);
    const sin = Math.sin(rotation.angle);

    switch (rotation.plane) {
      case 'xy': { const nX = x*cos - y*sin; const nY = x*sin + y*cos; x = nX; y = nY; break; }
      case 'xz': { const nX = x*cos - z*sin; const nZ = x*sin + z*cos; x = nX; z = nZ; break; }
      case 'xw': { const nX = x*cos - w*sin; const nW = x*sin + w*cos; x = nX; w = nW; break; }
      // ...
      case 'zw': { const nZ = z*cos - w*sin; const nW = z*sin + w*cos; z = nZ; w = nW; break; }
    }
  }
  return { ...point, x, y, z, w };
}
```

_Code Annotations:_

- `rotate4D` applies each rotation in sequence to the mutable `{x, y, z, w}` accumulator. Each case is a 2D rotation constrained to one of the six coordinate planes.
- The XW, YW, ZW planes are the "4D-only" rotations — they mix the w-axis with a spatial axis, producing isoclinic rotation with no 3D analog.

### The Math Connection

Stereographic projection from 4D to 3D is analogous to the 3D→2D case: a point light source at $(0,0,0,d)$ projects the 4D scene onto the $w=0$ hyperplane. Points closer to the light (larger $w$) project farther from the origin — creating the characteristic "inner cube" of the tesseract projection.

### The 'Why'

**Stereographic over orthographic:** Stereographic projection preserves angles (conformal) and shows depth cues via size variation — distant 4D vertices appear larger in projection. Orthographic would lose all w-depth information, making the tesseract look like overlapping 3D cubes without perspective.

---

## Block 3: W-Slice Cross-Sections & DOM Slider

### The Logic

`computeCrossSection(vertices, edges, wValue)` filters the 4D edge list: for each edge, interpolates vertices where one endpoint has $w > wValue$ and the other has $w < wValue$. The intersection point is $v_0 + (v_1 - v_0) \cdot \frac{wValue - w_0}{w_1 - w_0}$. A `createWSlider()` method builds a DOM `<input type="range">` bound to the w-value for interactive cross-section exploration.

```typescript
createTesseract(size: number = 1): TesseractVertex[] {
  const vertices: TesseractVertex[] = [];
  let id = 0;
  for (let i = 0; i < 16; i++) {
    const x = (i & 1 ? 1 : -1) * size;
    const y = (i & 2 ? 1 : -1) * size;
    const z = (i & 4 ? 1 : -1) * size;
    const w = (i & 8 ? 1 : -1) * size;
    vertices.push({ id: id++, x, y, z, w });
  }
  return vertices;
}

createTesseractEdges(): TesseractEdge[] {
  const edges: TesseractEdge[] = [];
  const vertices = this.createTesseract(1);
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const v1 = vertices[i]; const v2 = vertices[j];
      let diffs = 0;
      if (v1.x !== v2.x) diffs++;
      if (v1.y !== v2.y) diffs++;
      if (v1.z !== v2.z) diffs++;
      if (v1.w !== v2.w) diffs++;
      if (diffs === 1) edges.push({ from: v1.id, to: v2.id });
    }
  }
  return edges;
}

// ...

createWSlider(options?: {
  min?: number; max?: number; step?: number;
  onChange?: (w: number) => void; container?: HTMLElement;
}): HTMLInputElement {
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = String(options?.min ?? -2);
  slider.max = String(options?.max ?? 2);
  slider.step = String(options?.step ?? 0.1);
  slider.value = String(this.config.wSlice);

  // ... label and event listener wiring ...

  slider.addEventListener('input', (e) => {
    const value = parseFloat((e.target as HTMLInputElement).value);
    this.config.wSlice = value;
    options?.onChange?.(value);
  });
  return slider;
}
```

_Code Annotations:_

- `createTesseract` uses bitwise tricks: each of the 16 vertices is enumerated by bits 0–3 mapping to x/y/z/w sign choices, producing all $(\pm 1)^4$ combinations.
- `createTesseractEdges` connects vertices differing in exactly one coordinate (Hamming distance = 1), yielding the 32 edges of a hypercube.
- `createWSlider` builds a DOM range input and wires its `input` event to update `this.config.wSlice` and invoke the caller's `onChange` callback.

### The Math Connection

A w-slice at $w = w_0$ is the 3D intersection of the 4D object with the hyperplane $w = w_0$. For the tesseract, this produces a sequence of 3D shapes: point → cube → truncated cube → cube → point as $w_0$ sweeps from $-1$ to $+1$.

### The 'Why'

**Edge interpolation over vertex filtering:** Simply filtering vertices at $|w - w_0| < \epsilon$ would miss most of the cross-section geometry. Interpolating edge crossings recovers the full intersection polygon, including faces that span between original vertices.

---

## Key Functions & Methods

| Method                                 | Description                     |
| -------------------------------------- | ------------------------------- |
| `rotXW(θ)` / `rotYW(θ)` / `rotZW(θ)`   | 4D w-axis rotation matrices     |
| `rotXY(θ)` / `rotXZ(θ)` / `rotYZ(θ)`   | 4D spatial rotation matrices    |
| `createTesseract()`                    | Generate 16 vertices + 32 edges |
| `project4Dto3D(v4, d)`                 | Stereographic 4D→3D projection  |
| `computeCrossSection(verts, edges, w)` | W-slice cross-section           |
| `createWSlider()`                      | DOM slider for w-value control  |

## System Dependencies

- Three.js (`BufferGeometry`, `LineSegments`, `Matrix4`)
- DOM APIs: `document.createElement`

## ⚠️ Edge Cases & Stability Concerns

- **Projection distance $d = w$:** Division by zero when the 4D vertex has $w = d$. The code clamps $d - w$ to a minimum of 0.01 to prevent `Infinity` coordinates.
- **Edge parallel to w-slice:** If both endpoints have the same $w$ exactly equal to `wValue`, interpolation produces `0/0 = NaN`. Guard checks `Math.abs(w1 - w0) > 1e-10` before dividing.
- **Column-major convention mismatch:** Feeding row-major `Mat4` data into Three.js would silently transpose the rotation — visually wrong but no error.
