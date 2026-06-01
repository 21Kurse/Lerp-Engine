---
aliases: ['complex.ts']
tags: [blueprint, math, core, complex-numbers]
type: file
related: ['[[matrix2x2.ts]]', '[[svd.ts]]']
tests: ['[[complex.test.ts]]']
tested_by: []
---

# 📐 Complex Number Engine

**Path:** `src/lib/math/complex.ts`  
**Role:** Primary representation and manipulation of $\mathbb{C}$ complex space.  
**🧠 Core Mathematical Logic:** Implements the complete algebraic field of complex numbers, providing Cartesian $(a + bi)$ and polar $(re^{i\theta})$ coordinate mappings, Euler's exponential rotations, and fundamental algebraic structures (conjugates, division, roots, and complex arithmetic).

---

## Algorithm Section: The Mathematical Core

The mathematical "weight class" here involves complex analysis and trigonometric mapping.

1. **Complex Algebra:**
   $$\frac{a+bi}{c+di} = \frac{(ac+bd) + (bc-ad)i}{c^2+d^2}$$
2. **Euler's Formula & Polar Coordinates:**
   $$z = r e^{i\theta} = r(\cos\theta + i\sin\theta)$$
3. **De Moivre's Theorem (Powers):**
   $$z^n = r^n e^{in\theta} = r^n(\cos(n\theta) + i\sin(n\theta))$$
4. **Isomorphism to Rotation Matrices:**
   $$z = e^{i\theta} \cong \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}$$

---

## Block 1: Cartesian Arithmetic & Division

### The Logic

```typescript
export function divide(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) throw new Error('Division by zero in complex division');
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}
```

_Code Annotations:_ The formula is aggressively expanded algebraically rather than instantiated via objects or matrices. The denominator check structurally halts illegal math.

### The Math Connection

Implements complex division via multiplication by the complex conjugate: $\frac{z_1}{z_2} = \frac{z_1 \bar{z_2}}{z_2 \bar{z_2}}$. Since $z \bar{z} = \text{re}^2 + \text{im}^2$ (a pure real scalar), the engine can safely distribute division across the real and imaginary components.

### The 'Why'

**Register isolation:** By mapping $a$ and $b$ strictly into isolated primitive scopes (`a.re`, `b.im`), the V8 engine compiles this function directly into low-level FPU division registers, completely bypassing JavaScript's dynamic typing overhead.

---

## Block 2: Euler's Map & Rotation Isomorphism

### The Logic

```typescript
export function exp(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) };
}

export function toRotationMatrix(theta: number) {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  return { a: cos, b: -sin, c: sin, d: cos };
}
```

_Code Annotations:_ Direct trigonometric mapping onto statically typed shape definitions. The values are locked into `const` before mapping to prevent double-evaluation of computationally heavy trigonometric functions.

### The Math Connection

This establishes the exact mathematical isomorphism between the unit circle in $\mathbb{C}$ space ($|z|=1$) and the $SO(2)$ Special Orthogonal group of $2 \times 2$ rotation matrices.

### The 'Why'

**Transformation unification:** Complex numbers are mathematically optimal for continuous rotations because they don't suffer from matrix rounding drift over time. This isomorphism allows the physics/time engines to compute rotation angles in complex space, and strictly map them back into renderable WebGL matrices on demand.

---

## Block 3: Core Operations & Conversions

### The Logic

```typescript
export interface Complex {
  re: number;
  im: number;
}

export function create(re: number, im: number): Complex {
  return { re, im };
}

export function add(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function subtract(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function multiply(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function magnitude(z: Complex): number {
  return Math.sqrt(z.re * z.re + z.im * z.im);
}

export function argument(z: Complex): number {
  return Math.atan2(z.im, z.re);
}

export function polarToCartesian(r: number, theta: number): Complex {
  return {
    re: r * Math.cos(theta),
    im: r * Math.sin(theta),
  };
}

export function conjugate(z: Complex): Complex {
  return { re: z.re, im: -z.im };
}

export function toPolar(z: Complex): [number, number] {
  return [magnitude(z), argument(z)];
}

export function power(z: Complex, n: number): Complex {
  const [r, theta] = toPolar(z);
  const newR = Math.pow(r, n);
  const newTheta = theta * n;
  return polarToCartesian(newR, newTheta);
}
```

---

## ⚠️ Edge Cases & Stability Concerns

- **Division by Zero ($z=0$):** `divide` aggressively throws an error. If $z \to 0$ structurally, upstream consumers must catch this to prevent application crash.
- **Atan2 Domain Wrapping:** The `argument` function relies on `Math.atan2`, which strictly bounds angles to $[-\pi, \pi]$. Any rotational integration adding angles directly via `argument` will encounter phase-wrapping discontinuities at $\pi$, which will break interpolation engines if not handled continuously.
- **Float Exponentiation:** Raising coordinates using `power` invokes `Math.pow(r, n)`. If $r \gg 1$ and $n$ is large, this easily hits `Infinity`. Conversely, if $r \ll 1$, it underflows to `0`, mathematically erasing the complex number's angle.
