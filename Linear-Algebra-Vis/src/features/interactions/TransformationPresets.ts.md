---
aliases:
  - TransformationPresets.ts
tags:
  - blueprint
  - feature
  - interaction
  - transformation
  - presets
  - rotation
  - reflection
  - shear
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[matrix3x3.ts]]'
tests: []
tested_by: []
---

# 🔄 Transformation Presets — Standard Matrix Library

**Path:** `src/features/interactions/TransformationPresets.ts`
**Role:** Library of standard linear transformation matrices (identity, rotation, scaling, reflection, shear, projection) with parameterized generators and custom preset management.

---

## Block 1: Preset Registry & Categories

### The Logic

`TransformationPresets` maintains two maps: `presets` (built-in, immutable) and `customPresets` (user-added). Built-in presets: `identity2x2`, `identity3x3`, `scale2x2`, `scale3x3`, `rotate2d`, `rotateX/Y/Z`, `reflectX/Y/Origin`, `shearX/Y`, `projectX/Y`. Categories: `'basic' | 'rotation' | 'reflection' | 'shear' | 'projection' | 'scaling'`. `getByCategory(cat)` and `search(query)` filter across both maps.

```typescript
export class TransformationPresets {
  private presets: Map<string, TransformationPreset>;
  private customPresets: Map<string, TransformationPreset>;

  constructor() {
    this.presets = new Map();
    this.customPresets = new Map();
    this.initializePresets();
  }

  private initializePresets(): void {
    // Identity matrices
    this.presets.set('identity2x2', {
      id: 'identity2x2',
      name: 'Identity (2x2)',
      description: '2D identity matrix - no transformation',
      type: 'identity2x2',
      matrix2x2: createMatrix2x2(1, 0, 0, 1),
      category: 'basic',
      tags: ['identity', '2d', 'no-op'],
    });
    // ... scale, rotation, reflection, shear, projection presets follow same pattern
  }

  getByCategory(category: string): TransformationPreset[] {
    const all = this.getAllPresets();
    return all.filter((p) => p.category === category);
  }

  search(query: string): TransformationPreset[] {
    const lowerQuery = query.toLowerCase();
    const all = this.getAllPresets();
    return all.filter(
      (p) =>
        p.name.toLowerCase().includes(lowerQuery) ||
        p.description.toLowerCase().includes(lowerQuery) ||
        p.tags.some((tag) => tag.includes(lowerQuery))
    );
  }
}
```

_Code Annotations:_

- `presets` and `customPresets` are separate `Map` instances so built-ins are never accidentally deleted; `getAllPresets()` concatenates values from both.
- `search()` is case-insensitive and matches across name, description, and tags — broad discoverability for users.

### The Architecture Connection

The preset library bridges the gap between "I want a rotation" and "the matrix is $\begin{pmatrix}\cos\theta & -\sin\theta \\ \sin\theta & \cos\theta\end{pmatrix}$". Users select a transformation conceptually; the library supplies the correct matrix.

### The 'Why'

**Separate built-in vs. custom maps:** Built-in presets can't be accidentally deleted. Custom presets live in a separate map, so clearing customs doesn't affect the standard library. Both maps are queried together via `getAllPresets()`.

---

## Block 2: Parameterized Matrix Generators

### The Logic

`applyParams(type, params)` constructs matrices from `TransformationParams`:

- `rotate2d(θ)` → $\begin{pmatrix}\cos\theta & -\sin\theta \\ \sin\theta & \cos\theta\end{pmatrix}$
- `rotateX(θ)` → 3×3 rotation about x-axis
- `rotateY(θ)` → 3×3 rotation about y-axis
- `rotateZ(θ)` → 3×3 rotation about z-axis
- `scale2x2(sx, sy)` → $\text{diag}(s_x, s_y)$
- `scale3x3(sx, sy, sz)` → $\text{diag}(s_x, s_y, s_z)$
- `shearX(k)` → $\begin{pmatrix}1 & k \\ 0 & 1\end{pmatrix}$
- `shearY(k)` → $\begin{pmatrix}1 & 0 \\ k & 1\end{pmatrix}$

Missing parameters default to identity values (scale = 1, shear = 0).

```typescript
createRotation2D(angle: number): Mat2x2 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return createMatrix2x2(cos, -sin, sin, cos);
}

applyParams(type: TransformationType, params: TransformationParams): Mat2x2 | Matrix3x3 | null {
  switch (type) {
    case 'rotate2d':
      return params.angle !== undefined ? this.createRotation2D(params.angle) : null;
    case 'rotateX':
      return params.angle !== undefined ? this.createRotationX(params.angle) : null;
    // ... rotateY, rotateZ follow same guard pattern
    case 'scale2x2':
      return this.createScale2D(params.scaleX ?? 1, params.scaleY ?? 1);
    case 'scale3x3':
      return this.createScale3D(params.scaleX ?? 1, params.scaleY ?? 1, params.scaleZ ?? 1);
    case 'shearX':
      return this.createShearX(params.shearFactor ?? 0);
    case 'shearY':
      return this.createShearY(params.shearFactor ?? 0);
    default:
      return null;
  }
}
```

_Code Annotations:_

- `createRotation2D` directly implements the $SO(2)$ matrix formula; `createMatrix2x2` is a thin wrapper that builds `{ a, b, c, d }`.
- `applyParams` returns `null` for rotation types when `angle` is missing — rotations require an angle, while scale/shear can default to identity values.

### The Math Connection

2D rotation matrices are elements of $SO(2)$ — the special orthogonal group of $\mathbb{R}^2$. The three 3D rotation matrices generate $SO(3)$ via Euler angles. Shear matrices have determinant 1 (area-preserving) but are not orthogonal — they deform without changing area.

### The 'Why'

**Default to identity:** `scaleX ?? 1` means calling `applyParams('scale2x2', {})` returns the identity, not an error. This allows partial parameter specification: "scale Y by 2" without specifying X.

---

## Block 3: Custom Presets & Search

### The Logic

`addCustomPreset(name, description, matrix, category, tags)` generates a unique ID (`transform-{timestamp}-{random}`), detects 2×2 vs 3×3 via `'m00' in matrix`, and adds to `customPresets`. `search(query)` performs case-insensitive matching against `name`, `description`, and `tags`. Results from both maps are concatenated.

```typescript
function generateId(): string {
  return `transform-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

addCustomPreset(
  name: string,
  description: string,
  matrix: Mat2x2 | Matrix3x3,
  category: string = 'custom',
  tags: string[] = []
): string {
  const id = generateId();
  const is3x3 = 'm00' in matrix;

  const preset: TransformationPreset = {
    id,
    name,
    description,
    type: 'custom',
    category: category as any,
    tags,
    ...(is3x3 ? { matrix3x3: matrix as Matrix3x3 } : { matrix2x2: matrix as Mat2x2 }),
  };

  this.customPresets.set(id, preset);
  return id;
}
```

_Code Annotations:_

- `generateId()` combines a timestamp with a random base-36 substring — simple but not cryptographically unique.
- `'m00' in matrix` is the type discriminant: `Mat2x2` uses `a, b, c, d` keys while `Matrix3x3` uses `m00, m01, ...` keys; checking for `m00` reliably distinguishes them.
- The spread `...(is3x3 ? ...)` conditionally places the matrix under the correct preset field.

### The 'Why'

**`'m00' in matrix` for 3×3 detection:** `Mat2x2` has fields `a, b, c, d`. `Matrix3x3` has `m00, m01, ...`. Checking for `m00` is the minimal discriminant — no need for a `dimension` field.

---

## Key Functions & Methods

| Method                                            | Description                           |
| ------------------------------------------------- | ------------------------------------- |
| `getPreset(id)`                                   | Get preset by ID (built-in or custom) |
| `getAllPresets()`                                 | List all presets                      |
| `getByCategory(cat)`                              | Filter by category                    |
| `search(query)`                                   | Text search across name/desc/tags     |
| `applyParams(type, params)`                       | Generate parameterized matrix         |
| `createRotation2D(θ)`                             | 2D rotation matrix                    |
| `createRotationX/Y/Z(θ)`                          | 3D rotation matrices                  |
| `createScale2D/3D(...)`                           | Scaling matrices                      |
| `createShearX/Y(k)`                               | Shear matrices                        |
| `addCustomPreset(...)` / `removeCustomPreset(id)` | Manage custom presets                 |

## System Dependencies

- `Mat2x2` from `../../lib/math/types`
- `Matrix3x3` from `../../types/index`

## ⚠️ Edge Cases & Stability Concerns

- **Stale built-in preset matrices:** The preset entries store default (identity) matrices as their `matrix2x2`/`matrix3x3` field. To get an actual rotation, users must call `applyParams` or `createRotation2D` — the preset's stored matrix is always identity until parameterized.
- **`generateId()` uses `Date.now()`:** Two presets created in the same millisecond may collide on the timestamp portion. The `Math.random()` suffix reduces but doesn't eliminate this risk.
- **No validation on custom presets:** Any matrix object can be added as a custom preset, including ones with `NaN` or `Infinity` entries.
