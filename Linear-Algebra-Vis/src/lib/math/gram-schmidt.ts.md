---
aliases:
  - gram-schmidt.ts
tags:
  - blueprint
  - math
  - core
  - linear-algebra
  - Done
type: file
related:
  - '[[vector2d.ts]]'
  - '[[vector3d.ts]]'
tests:
  - '[[gram-schmidt.test.ts]]'
tested_by: []
---

# 📐 Gram-Schmidt Orthonormalization

**Path:** `src/lib/math/gram-schmidt.ts`
**Role:** Converts a set of linearly independent vectors into an orthonormal basis.

## 🧠 Core Mathematical Logic

The file implements the **Modified Gram-Schmidt (MGS)** algorithm. This gives us the option to select two vectors, let's say a (1) and b (2), it will make an orthonormal vector from a to the the side of b.
Additionally, it follow the vector while rotating by subtracting the projections from the updated vector as soon as they are calculated.

### Algorithm

For a set of vectors $\{v_1, v_2, \dots, v_n\}$:

1. Start with $u_1 = v_1$, normalize to get $e_1$.
2. For $i = 2 \dots n$:
   - Set $u_i = v_i$.
   - For $j = 1 \dots i-1$:
     - Subtract the projection of $u_i$ onto $e_j$: $u_i = u_i - (u_i \cdot e_j) e_j$.
   - Normalize $u_i$ to get $e_i$.

## 🔑 Key Functions

- `orthonormalize(vectors)`: 2D version.
- `orthonormalize3D(vectors)`: 3D version.
- `project(v, u)`: Projects vector $v$ onto $u$.
- `isOrthonormal(vectors)`: Validation utility for unit length and mutual orthogonality.

## ⚠️ Edge Cases & Stability

- **Linear Dependency**: If a vector is a linear combination of previous ones, its orthogonal component $u_i$ will be zero. The code checks if $\|u_i\| < 10^{-10}$ and discards it, preventing division by zero.
- **Floating Point**: Uses a tolerance of $10^{-10}$ for all equality checks.

## 🔗 Related Files

- **Used By:** [[GramSchmidt.ts]] (Feature visualizer).

---

## 🕵️ Deep-Dive Implementation Walkthrough

### **Block 1: Type Definitions & Dot Products**

**Code Segment:**

```typescript
type Vec2 = { x: number; y: number };
type Vec3 = { x: number; y: number; z: number };

function dot2(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
\`\`\`
```

**The Logic:**
We start by defining what 2D and 3D vectors look like (objects with x, y, and optionally z properties). Then, we define functions using | function dot2 and dot3 (parameters): type | that take two vectors, multiply their corresponding coordinates together, and sum them up into a single number.

**The Math Connection:**
This is the **Dot Product** (or inner product), written mathematically as $a \cdot b$. For 2D, $a \cdot b = a_x b_x + a_y b_y$.

**The 'Why':**
The dot product is the foundational building block for _everything_ else in this file. It allows us to measure angles between vectors, determine lengths, and figure out how much one vector overlaps with another. We write these as standalone utility functions to avoid duplicating the coordinate math throughout the algorithm.

---

### **Block 2: Projections**

```typescript
export function project(v: Vec2, u: Vec2): Vec2 {
  const factor = dot2(v, u) / dot2(u, u);
  return { x: u.x * factor, y: u.y * factor };
}

export function project3D(v: Vec3, u: Vec3): Vec3 {
  const factor = dot3(v, u) / dot3(u, u);
  return { x: u.x * factor, y: u.y * factor, z: u.z * factor };
}
\`\`\`
```

**The Logic:**
This code takes two vectors (\`v\` and \`u\`) and calculates a \`factor\`. It divides the dot product of both vectors by the dot product of \`u\` with itself. It then multiplies that \`factor\` by the coordinates of \`u\` to return a new vector.

export makes it available to other files in the project. basically "share with the rest of the system"

**`(v: Vec2, u: Vec2)`**: Defines two inputs (parameters), `v` and `u`, both constrained to the `Vec2` shape (having `x` and `y`).

Vec 2, like number before, specifies what the final result's format should be.

**`const factor`**: Creates a **constant** (unchanging) variable. It stores the "scalar projection" value.

- **The Math**: It's the length of the shadow $v$ casts on $u$, divided by the length of $u$. This tells you _how much_ of $u$ you need to match $v$'s direction.
  **`dot2(v, u) / dot2(u, u)`**: The formula for the projection coefficient.

**`return { x: u.x * factor, y: u.y * factor }`**: Creates and sends back a new vector. It takes the direction of $u$ and scales it by the `factor` to create the actual "shadow" vector.

**The Math Connection:**
This is the **Vector Projection** formula: $\text{proj}_u(v) = \frac{v \cdot u}{u \cdot u} u$. It calculates the exact "shadow" that vector $v$ casts onto vector $u$.

**The 'Why':**
Gram-Schmidt works by taking a vector and subtracting all the parts of it that point in the direction of the other vectors. To subtract those parts, we first have to calculate exactly what those parts are. This projection function isolates that overlapping part.

---

### **Block 3: Vector Subtraction and Normalization**

\*\*Code Segment:

```typescript
function sub2(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function normalize2(v: Vec2): Vec2 {
  const mag = Math.sqrt(dot2(v, v));
  if (mag < 1e-10) {
    return { x: 0, y: 0 };
  }
  return { x: v.x / mag, y: v.y / mag };
}

function normalize3(v: Vec3): Vec3 {
  const mag = Math.sqrt(dot3(v, v));
  if (mag < 1e-10) {
    return { x: 0, y: 0, z: 0 };
  }
  return { x: v.x / mag, y: v.y / mag, z: v.z / mag };
}
\
```

**The Logic:**
\`sub2\` and \`sub3\` subtract the coordinates of one vector from another. \`normalize2\` and \`normalize3\` calculate the total length of a vector (its magnitude), check if it's practically zero (using a tiny threshold \`1e-10\`), and then divide each coordinate by that length.

Function create for 2d and 3d subtraction. Another one for normalization.
mag for magnitude, const to prevent the value from being changed after it is calculated.

- **With Minus (`-`):** You are saying: _"Give me Vector A, but subtract everything it has in common with Vector B."_ Result: **Perfect 90°.**
- **With Plus (`+`):** You are saying: _"Give me Vector A, and add even more of Vector B to it."_ Result: **The vectors start to merge or point in the same direction.**

**The Math Connection:**

- Subtraction is standard vector subtraction $a - b$.
- Normalization calculates the magnitude using the Pythagorean theorem $\Vert v \Vert = \sqrt{v \cdot v}$, and scales the vector to a unit vector $\hat{v} = \frac{v}{\Vert v \Vert}$.

**The 'Why':**

- We use subtraction to physically remove the "shadow" (projection) of one vector from another, ensuring they are perfectly perpendicular (orthogonal).
- We use normalization to shrink or stretch the perpendicular vector so its length is exactly \`1\` (ortho*normal*). The \`1e-10\` threshold (epsilon) protects against dividing by zero if the vector was completely cancelled out.

---

### **Block 4: Modified Gram-Schmidt 2D Algorithm**

**Code Segment:**

```typescript
export function orthonormalize(vectors: Vec2[]): Vec2[] {
  const result: Vec2[] = [];

  for (let i = 0; i < vectors.length; i++) {
    let current = { ...vectors[i] };

    for (let j = 0; j < result.length; j++) {
      const proj = project(current, result[j]);
      current = sub2(current, proj);
    }

    const mag = Math.sqrt(dot2(current, current));
    if (mag > 1e-10) {
      result.push({ x: current.x / mag, y: current.y / mag });
    }
  }

  return result;
}
\`\`\`
```

**The Logic:**
The code loops over an array of input vectors. For each vector, it copies it into \`current\`. Then, it loops over the \`result\` array (the perfectly straight vectors we've already finished). It calculates the projection of \`current\` onto the finished vector \`result[j]\`, and immediately subtracts that projection from \`current\`. Finally, it calculates the new magnitude of \`current\`. If the vector hasn't been completely erased to zero, it divides by the magnitude to make its length 1, and saves it into the \`result\` array.

const result is used to store the finished, perpend vectors in an empty array
{...vectors} is used to clone the input vectors
the outer loop (i) selects the next raw vector and makes a cloned called `current`
the inner loop (j) compares the `current` vector against every vector that has been stored in the `const result`
`const mag` calculates the magnitude to make it exactly 1 unit long.
lastly, it pushes the vector into the result.

**The Math Connection:**
This implements the **Modified Gram-Schmidt Process**: $u_k = v_k - \sum_{j=1}^{k-1} \text{proj}_{u_j}(v_k)$, followed by $e_k = \frac{u_k}{\Vert u_k \Vert}$.

**The 'Why':**
This is the heart of the module. We use the _Modified_ Gram-Schmidt process (subtracting against each finished vector one-by-one immediately) rather than the _Classical_ process (calculating all projections first, then subtracting all at once). The modified version is mathematically equivalent but significantly more robust against floating-point rounding errors on computers.

---

### **Block 5: Modified Gram-Schmidt 3D Algorithm**

**Code Segment:**

```typescript
export function orthonormalize3D(vectors: Vec3[]): Vec3[] {
  const result: Vec3[] = [];

  for (let i = 0; i < vectors.length; i++) {
    let current = { ...vectors[i] };

    for (let j = 0; j < result.length; j++) {
      const proj = project3D(current, result[j]);
      current = sub3(current, proj);
    }

    const mag = Math.sqrt(dot3(current, current));
    if (mag > 1e-10) {
      result.push({ x: current.x / mag, y: current.y / mag, z: current.z / mag });
    }
  }

  return result;
}
```

\`\`\`

**The Logic:**
This is completely identical to the 2D version (\`orthonormalize\`), but it operates on vectors with an extra \`z\` coordinate using the 3D specific projection and subtraction functions.

**The Math Connection:**
The exact same Modified Gram-Schmidt process, just projected into $\mathbb{R}^3$.

**The 'Why':**
Instead of writing complex generic logic that handles arrays of arbitrary sizes, writing specialized 2D and 3D functions avoids performance overhead, keeping the visualizer's rendering loop as fast as possible.

---

### **Block 6: Testing Validation Functions**

**Code Segment:**

```typescript
export function isOrthonormal(vectors: Vec2[]): boolean {
  const epsilon = 1e-10;

  for (let i = 0; i < vectors.length; i++) {
    const mag = Math.sqrt(dot2(vectors[i], vectors[i]));
    if (Math.abs(mag - 1) > epsilon) {
      return false;
    }

    for (let j = i + 1; j < vectors.length; j++) {
      if (Math.abs(dot2(vectors[i], vectors[j])) > epsilon) {
        return false;
      }
    }
  }

  return true;
}

export function isOrthonormal3D(vectors: Vec3[]): boolean {
  // Identical logic to 2D but using dot3
}
```

\`\`\`

**The Logic:**
These functions verify if a list of vectors passed the Gram-Schmidt test. First, they check if every vector's magnitude is exactly 1 (give or take a tiny \`epsilon\`, ). Then, they loop through every pair of vectors and calculate their dot product. If the dot product of any pair isn't exactly 0 (give or take \`epsilon\`), they return \`false\`. Otherwise, they return \`true\`.

- `const epsilon` is for tolerance, as computer are not perfect at math; this small number allows for tiny rounding error while still demanding near-perfection
- **`for (let i = 0...)`**: This loop picks each vector one by one to check its **length**.
- **`mag = Math.sqrt(...)`**: Calculates the current vector's magnitude.
- **`Math.abs(mag - 1) > epsilon`**:
  - **Logic:** "Is the length _almost_ exactly 1?"
  - **Action:** If it's too long or too short, it returns `false`. This checks for **Normalization**.
- **`for (let j = i + 1...)`**: This inner loop compares the current vector (`i`) against all **other** vectors (`j`) that haven't been checked yet.
- **`dot2(vectors[i], vectors[j])`**: Calculates the dot product between two different vectors.
- **`Math.abs(...) > epsilon`**:
  - **Logic:** "Is the dot product _almost_ zero?"
  - **Action:** If the dot product is not zero, the vectors aren't at a 90° angle. It returns `false`. This checks for **Orthogonality**.
- **`return true`**: If the code makes it through every loop without hitting a `false`, the set is officially **Orthonormal**.

**The Math Connection:**
This checks the two mathematical properties of an orthonormal basis:

1. **Normality:** $\Vert v_i \Vert = 1$
2. **Orthogonality:** $v_i \cdot v_j = 0$ (for $i \neq j$)

**The 'Why':**
We explicitly use an \`epsilon\` threshold (\`1e-10\`) here rather than \`mag === 1\` or \`dot === 0\`. Due to the nature of floating-point math in computers, the length of a vector might calculate as \`0.9999999999999999\`, which is practically 1 but strictly unequal to \`1.0\`. These functions are crucial for automated tests to verify the math engine is working correctly without failing due to computer rounding quirks.
