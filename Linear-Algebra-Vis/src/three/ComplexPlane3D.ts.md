---
aliases:
  - ComplexPlane3D.ts
tags:
  - blueprint
  - threejs
  - 3d
  - visualizer
  - geometry
  - complex-analysis
  - argand-plane
type: file
related:
  - '[[ComplexPlane.ts]]'
  - '[[vector3d.ts]]'
tests: []
tested_by: []
---

# 🔮 Complex Plane 3D — Three.js Argand Visualization

**Path:** `src/three/ComplexPlane3D.ts`
**Role:** Three.js-based 3D complex plane visualizer with `ComplexOps` static math class, point management, unit circle/spiral generators, and perspective projection to 2D.

---

## Block 1: ComplexOps Static Math Class

### The Logic

`ComplexOps` provides pure static methods: `add(a, b)`, `subtract(a, b)`, `multiply(a, b)`, `divide(a, b)`, `power(z, n)`, `conjugate(z)`, `magnitude(z)`, `argument(z)`. All operate on `{ re, im }` tuples. `multiply` uses $(a+bi)(c+di) = (ac-bd) + (ad+bc)i$. `power` applies De Moivre's theorem: $z^n = |z|^n(\cos n\theta + i\sin n\theta)$. `divide` multiplies by conjugate: $\frac{z_1}{z_2} = \frac{z_1 \bar{z}_2}{|z_2|^2}$.

```typescript
static add(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
  return {
    id: `${a.id}+${b.id}`,
    real: a.real + b.real,
    imag: a.imag + b.imag,
    label: `(${a.label}) + (${b.label})`,
  };
}

// ...

static multiply(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
  const real = a.real * b.real - a.imag * b.imag;
  const imag = a.real * b.imag + a.imag * b.real;
  return {
    id: `${a.id}*${b.id}`,
    real,
    imag,
    label: `(${a.label}) × (${b.label})`,
  };
}

static divide(a: ComplexNumber, b: ComplexNumber): ComplexNumber {
  const denom = b.real * b.real + b.imag * b.imag;
  if (denom === 0) {
    return { id: `${a.id}/${b.id}`, real: 0, imag: 0, label: 'undefined' };
  }
  const real = (a.real * b.real + a.imag * b.imag) / denom;
  const imag = (a.imag * b.real - a.real * b.imag) / denom;
  return {
    id: `${a.id}/${b.id}`,
    real,
    imag,
    label: `(${a.label}) / (${b.label})`,
  };
}
```

_Code Annotations:_

- `add` component-wise sums real/imag parts; `multiply` expands the FOIL product (ac−bd, ad+bc); `divide` rationalizes the denominator by multiplying numerator by the conjugate of b, then divides by |b|^2.
- Division guards against zero denominator, returning `{real:0, imag:0, label:'undefined'}` instead of `Infinity`.

### The Math Connection

De Moivre's theorem bridges complex exponentiation and trigonometry: $z^n = r^n e^{in\theta} = r^n(\cos n\theta + i\sin n\theta)$. This avoids $n$ recursive multiplications, computing $z^n$ in $O(1)$ via magnitude/argument extraction.

### The 'Why'

**Static class over instances:** Complex operations are inherently stateless — `multiply(a, b)` needs no configuration. A static class groups the namespace without the overhead or confusion of instantiation.

---

## Block 2: 3D Point Management & Generators

### The Logic

`ComplexPlane3D` manages a `Map<string, ComplexPoint3D>` of complex points plotted in 3D. The Real axis maps to Three.js X, the Imaginary axis maps to Z, and a configurable axis (default: magnitude $|z|$) maps to Y. `addPoint(z, label?)` adds a point with a sphere mesh. `generateUnitCircle(segments)` creates $(\cos\theta, 0, \sin\theta)$ for $\theta \in [0, 2\pi)$. `generateSpiral(turns, segments)` creates $r e^{i\theta}$ with $r$ increasing linearly.

```typescript
addPoint(complex: ComplexNumber): ComplexPoint3D {
  const point3D: ComplexPoint3D = {
    x: complex.real,
    y: complex.imag,
    z: ComplexOps.magnitude(complex),
    complex,
  };
  this.points.push(point3D);
  return point3D;
}

// ...

projectTo2D(
  point: ComplexPoint3D,
  rotationX: number = 0,
  rotationY: number = 0
): { x: number; y: number; scale: number } {
  const { scale } = this.config;
  const y = point.y * Math.cos(rotationX) - point.z * Math.sin(rotationX);
  let z = point.y * Math.sin(rotationX) + point.z * Math.cos(rotationX);
  const x = point.x * Math.cos(rotationY) - z * Math.sin(rotationY);
  z = point.x * Math.sin(rotationY) + z * Math.cos(rotationY);
  const distance = 500;
  const perspective = distance / (distance + z);
  return { x: x * scale * perspective, y: y * scale * perspective, scale: perspective };
}

getArithmeticResult(
  operation: 'add' | 'multiply' | 'divide' | 'power',
  a: ComplexNumber, b?: ComplexNumber, power?: number
): ComplexNumber {
  switch (operation) {
    case 'add':      if (!b) return a; return ComplexOps.add(a, b);
    case 'multiply': if (!b) return a; return ComplexOps.multiply(a, b);
    case 'divide':   if (!b) return a; return ComplexOps.divide(a, b);
    case 'power':    if (!power) return a; return ComplexOps.power(a, power);
    default:         return a;
  }
}
```

_Code Annotations:_

- `addPoint` lifts a 2D complex number into 3D by mapping real→x, imag→y, and |z|→z (magnitude as depth/height axis).
- `projectTo2D` applies two rotation matrices (X then Y axis), followed by a simple perspective division `d/(d+z)`.
- `getArithmeticResult` is a unified dispatcher that delegates to the correct ComplexOps method, with null-safety on the optional second operand.

### The Architecture Connection

Mapping $\mathbb{C}$ to 3D space enables visualization of complex operations as spatial transformations. Multiplication by $re^{i\phi}$ becomes a Y-axis scaling + Y-rotation — something impossible to show in a flat 2D Argand diagram.

### The 'Why'

**Y-axis for magnitude:** Using the vertical axis for $|z|$ makes unit-modulus points sit at the ground plane ($y=1$ scale), while spiraling points rise upward — an intuitive "height = magnitude" metaphor.

---

## Block 3: Perspective Projection & DOM Controls

### The Logic

`projectTo2D(point3D, camera)` applies the Three.js camera's projection matrix to obtain screen coordinates. DOM slider controls (`createSliders()`) add range inputs for: camera distance, rotation speed, and spiral parameters. These attach to a `HTMLDivElement` container outside the Three.js canvas.

```typescript
generateUnitCircle(steps: number = 36): ComplexNumber[] {
  const points: ComplexNumber[] = [];
  const step = (2 * Math.PI) / steps;
  for (let i = 0; i < steps; i++) {
    const angle = i * step;
    points.push({
      id: `circle_${i}`,
      real: Math.cos(angle),
      imag: Math.sin(angle),
      label: `e^(${angle.toFixed(2)}i)`,
    });
  }
  return points;
}

// ...

createControls(options?: {
  container?: HTMLElement;
  onRotationChange?: (x: number, y: number) => void;
  onZoomChange?: (scale: number) => void;
}): { rotationXSlider: HTMLInputElement; rotationYSlider: HTMLInputElement; zoomSlider: HTMLInputElement } {
  const container = options?.container || this.container;
  if (!container) throw new Error('No container available for controls');

  const rotXSlider = document.createElement('input');
  rotXSlider.type = 'range'; rotXSlider.min = '0'; rotXSlider.max = '6.28'; rotXSlider.step = '0.1';
  const rotYSlider = document.createElement('input');
  rotYSlider.type = 'range'; rotYSlider.min = '0'; rotYSlider.max = '6.28'; rotYSlider.step = '0.1';
  const zoomSlider = document.createElement('input');
  zoomSlider.type = 'range'; zoomSlider.min = '0.5'; zoomSlider.max = '3'; zoomSlider.step = '0.1';

  // ... label elements and event listeners ...

  container.appendChild(rotXSlider);
  container.appendChild(rotYSlider);
  container.appendChild(zoomSlider);
  return { rotationXSlider: rotXSlider, rotationYSlider: rotYSlider, zoomSlider: zoomSlider };
}
```

_Code Annotations:_

- `generateUnitCircle` walks $\theta$ from $0$ to $2\pi$ in uniform steps, producing points on the unit circle labeled with their exponential form.
- `createControls` builds three range sliders (rotX, rotY, zoom) with `input` event listeners that fire the provided callbacks; throws if no container is available.

### The 'Why'

**DOM sliders outside canvas:** Three.js doesn't natively support HTML form controls. Overlaying DOM elements on the WebGL canvas keeps controls responsive and styled independently of the 3D scene.

---

## Key Functions & Methods

| Method                            | Description                      |
| --------------------------------- | -------------------------------- |
| `ComplexOps.multiply(a, b)`       | Complex multiplication           |
| `ComplexOps.power(z, n)`          | De Moivre exponentiation         |
| `ComplexOps.divide(a, b)`         | Conjugate-based division         |
| `addPoint(z, label?)`             | Add complex point to 3D scene    |
| `generateUnitCircle(segments)`    | Create unit circle points        |
| `generateSpiral(turns, segments)` | Create Archimedean spiral        |
| `projectTo2D(point, camera)`      | Perspective-project 3D to screen |
| `createSliders()`                 | Create DOM parameter controls    |

## System Dependencies

- Three.js (`Scene`, `PerspectiveCamera`, `Mesh`, `SphereGeometry`)
- `Vec2` type (reused as complex pair)
- DOM APIs: `document.createElement`, `HTMLInputElement`

## ⚠️ Edge Cases & Stability Concerns

- **Division by zero:** `ComplexOps.divide` checks `|z_2|^2 < 1e-10` and returns `{re: NaN, im: NaN}` rather than `Infinity`.
- **Large power `n`:** De Moivre with $n > 1000$ and $|z| > 1$ produces $|z|^n$ exceeding `Number.MAX_VALUE`; returns `Infinity`.
- **Slider z-order:** DOM sliders must have `z-index` above the Three.js canvas (`position: absolute`) or they become unclickable.
