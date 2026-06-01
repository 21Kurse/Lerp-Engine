---
aliases:
  - types.ts
tags:
  - blueprint
  - math
  - definitions
  - types
  - Done
type: file
related:
  - '[[vector2d.ts]]'
  - '[[matrix2x2.ts]]'
  - '[[vector3d.ts]]'
  - '[[matrix3x3.ts]]'
tests: []
tested_by: []
---

# 📐 Math Type Definitions

**Path:** `src/lib/math/types.ts`  
**Role:** Primary static type definitions for linear algebra data structures.  
**🧠 Core Mathematical Logic:** This defines the strict, primitive structural typing for spatial geometric objects, specifically $n$-dimensional vectors ($\mathbb{R}^2, \mathbb{R}^3, \mathbb{R}^4$), linear transformation tensors ($\mathcal{M}_{2\times2}$), and the complex plane ($\mathbb{C}$).

---

## Algorithm Section: The Mathematical Core

There are no dynamic algorithms here, but the data schema is fundamental.

- **Vectors ($v \in \mathbb{R}^n$):** Explicitly mapped to Cartesian coordinates $x, y, z, w$.
- **Matrices ($A \in \mathcal{M}_{2 \times 2}$):** Mapped statically to $a, b, c, d$.
- **Complex Space ($z \in \mathbb{C}$):** Mapped strictly to real (`re`) and imaginary (`im`) bounds.

---

## Block 1: Primitive Value Object Architecture

### The Logic

```typescript
export interface Mat2x2 {
  a: number; // (0,0) - top-left
  b: number; // (0,1) - top-right
  c: number; // (1,0) - bottom-left
  d: number; // (1,1) - bottom-right
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Complex {
  re: number; // Real part
  im: number; // Imaginary part
}
```

_Code Annotations:_ The codebase strictly uses `interface` definitions over instantiated ES6 `class` definitions. Every matrix or vector is inherently a standard JS object literal `{}`.

### The Math Connection

This guarantees mathematical immutability by default within the function pipeline. Rather than having a `Vector3D` class with state-mutating `.normalize()` methods, math objects are passed as pure data payloads into pure algebraic functions (e.g., $f: \mathbb{R}^3 \to \mathbb{R}^3$).

### The 'Why'

**Serialization and V8 Payload Performance:** Classes in JavaScript carry prototype chain overhead and cannot be natively serialized to Web Workers or `localStorage` via JSON without hydration logic. By enforcing pure `interface` definitions, the engine can blindly blast arrays of vectors to a WebGL pipeline or multi-threaded worker as raw contiguous memory blocks.

---

## ⚠️ Edge Cases & Stability Concerns

- **Loss of Prototype Helpers:** Because these are pure objects, you cannot call `v1.add(v2)`. You must compose the functions: `add(v1, v2)`. Attempting to attach methods to these types later will break the strict JSON serialization pipeline expected by the state manager.
