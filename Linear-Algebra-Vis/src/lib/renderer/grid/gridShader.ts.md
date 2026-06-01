---
aliases:
  - gridShader.ts
tags:
  - blueprint
  - renderer
  - shader
  - glsl
  - webgl
  - conformal
type: file
related:
  - '[[GridRenderer.ts]]'
  - '[[hexToVec4.ts]]'
tests: []
tested_by: []
---

# 🔲 Grid Shader — GLSL ES 3.0 Grid & Conformal Maps

**Path:** `src/lib/renderer/grid/gridShader.ts`
**Role:** Contains GLSL ES 3.0 vertex and fragment shaders for infinite grid rendering, with conformal mapping inverses (square root, exp, inversion), `smoothstep` anti-aliased lines, and WebGL program creation helpers.

---

## Block 1: Vertex & Fragment Shader Structure

### The Logic

The vertex shader is a minimal pass-through: `gl_Position = vec4(a_position, 0.0, 1.0)` with `v_uv = a_position * 0.5 + 0.5` for UV mapping. The fragment shader computes grid line distance per pixel: for each fragment, it computes `worldPos = uvToWorld(v_uv, u_resolution, u_center, u_zoom)`, then checks `fract(worldPos.x / step)` and `fract(worldPos.y / step)` against line width thresholds. `smoothstep` produces anti-aliased edges.

```typescript
export const vertexShaderSource = [
  '#version 300 es',
  'precision highp float;',
  '',
  'in vec2 a_position;',
  'in vec2 a_texCoord;',
  '',
  'out vec2 v_texCoord;',
  '',
  'void main() {',
  '  gl_Position = vec4(a_position, 0.0, 1.0);',
  '  v_texCoord = a_texCoord;',
  '}',
].join('\n');
```

_Code Annotations:_

- GLSL ES 3.0 requires `#version 300 es` at line 1; `in`/`out` replace `attribute`/`varying` from ES 1.0.
- `a_texCoord` is passed through unchanged — the fragment shader uses it to compute per-pixel world position.

### The Architecture Connection

The full-screen quad + fragment shader pattern means the vertex shader is trivial (no geometry processing) and all visual complexity lives in the fragment shader. This maximizes GPU parallelism — every pixel is computed independently.

### The 'Why'

**`smoothstep` for anti-aliasing:** `smoothstep(lineWidth - 0.5, lineWidth + 0.5, distance)` creates a 1-pixel transition from full grid color to background. This is cheaper than MSAA and produces the same visual result for 1px grid lines.

---

## Block 2: Conformal Mapping Inverses

### The Logic

Three conformal map inverses are implemented as GLSL functions:

- `inverseSqrt(z)`: Maps screen position back through $w = z^2$: if screen shows $w$, the grid is drawn in $z$-space where $z = \sqrt{w}$. The shader uses the principal square root: `z = sqrt(w)` with branch cut along negative real axis.
- `inverseExp(z)`: $w = e^z$ inverse gives $z = \ln(w) = \ln|w| + i\arg(w)$. Computed in GLSL as `vec2(log(length(w)), atan(w.y, w.x))`.
- `inverseInversion(z)`: $w = 1/z$ is its own inverse: apply the same map again. The shader computes `z / dot(z, z)` (complex reciprocal as real 2D operation).

```typescript
export const fragmentShaderSource = [
  '#version 300 es',
  'precision highp float;',
  '',
  'uniform vec2 u_resolution;',
  'uniform vec2 u_offset;',
  'uniform float u_scale;',
  // ... other uniforms ...
  'uniform int u_mapping_type;',
  'uniform float u_t;',
  '',
  'in vec2 v_texCoord;',
  'out vec4 fragColor;',
  '',
  'float gridLine(float worldPos, float stepSize) {',
  '  float pos = abs(worldPos);',
  '  float dist = mod(pos, stepSize);',
  '  return min(dist, stepSize - dist);',
  '}',
  '',
  'vec2 inverse_square(vec2 w) {',
  '  float r = length(w);',
  '  float theta = atan(w.y, w.x);',
  '  float sqrt_r = sqrt(r);',
  '  float half_theta = theta * 0.5;',
  '  return vec2(sqrt_r * cos(half_theta), sqrt_r * sin(half_theta));',
  '}',
  '',
  'vec2 inverse_exp(vec2 w) {',
  '  float r = length(w);',
  '  float theta = atan(w.y, w.x);',
  '  return vec2(log(r), theta);',
  '}',
  '',
  'vec2 inverse_invert(vec2 w) {',
  '  float r2 = dot(w, w);',
  '  if (r2 == 0.0) return vec2(0.0);',
  '  return vec2(w.x / r2, -w.y / r2);',
  '}',
  // ... main() with conformal mix, grid distance, smoothstep ...
].join('\n');
```

_Code Annotations:_

- `gridLine()` computes the perpendicular distance from `worldPos` to the nearest grid line at `stepSize` intervals.
- Each inverse function operates on `vec2` representing a complex number; `mix(worldPos, inverse(worldPos), u_t)` smoothly transitions between mapped and unmapped grids.

### The Math Connection

Conformal maps preserve angles — meaning grid lines that cross at 90° in the pre-image still cross at 90° after mapping. This is the geometric hallmark that distinguishes conformal (analytic) maps from general smooth maps. The grid visually confirms angle preservation: curved lines still meet at right angles.

### The 'Why'

**Inverse map, not forward:** The shader renders by asking "what pre-image world position corresponds to this screen pixel?" For each screen point $w$, it computes $z = f^{-1}(w)$ and evaluates the grid at $z$. This avoids the need to rasterize the transformed grid explicitly and naturally handles the entire infinite plane.

---

## Block 3: Shader Compilation Helpers

### The Logic

`createShader(gl, type, source)` compiles a GLSL shader, checking `gl.getShaderParameter(shader, gl.COMPILE_STATUS)` and logging errors via `gl.getShaderInfoLog`. `createProgram(gl, vertexSrc, fragmentSrc)` links the two shaders, checking `gl.getProgramParameter(program, gl.LINK_STATUS)`. Both throw descriptive errors on failure.

```typescript
export function createShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${error}`);
  }
  return shader;
}

export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string
): WebGLProgram {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) throw new Error('Failed to create program');
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Program link error: ${error}`);
  }
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  return program;
}

export function createGridProgram(gl: WebGL2RenderingContext): WebGLProgram {
  return createProgram(gl, vertexShaderSource, fragmentShaderSource);
}
```

_Code Annotations:_

- Both helpers throw on failure — callers don't need to check return values.
- Shaders are deleted after linking (`gl.deleteShader`) to free GPU memory; the linked program retains the compiled code.

### The 'Why'

**Explicit error logging:** WebGL shader compilation errors are notoriously opaque — a single typo in GLSL produces a generic "compile failed" with a line-number-less log string. The helpers extract and surface the full log, drastically reducing debug time.

---

## Key Exports

| Export                           | Description                          |
| -------------------------------- | ------------------------------------ |
| `vertexShaderSource`             | GLSL ES 3.0 vertex shader            |
| `fragmentShaderSource`           | GLSL ES 3.0 fragment shader          |
| `createShader(gl, type, source)` | Compile GLSL shader with error check |
| `createProgram(gl, vs, fs)`      | Link shader program with error check |
| `CONFORMAL_MODES`                | Available conformal map identifiers  |

## System Dependencies

- WebGL2 API
- GLSL ES 3.0

## ⚠️ Edge Cases & Stability Concerns

- **GLSL precision:** Fragment shader uses `highp float` — required for grid computation. `mediump` would lose precision at zoom > $10^4$, producing visibly jittery lines.
- **Branch cut at negative real axis:** `inverseSqrt` uses the principal square root, meaning the pre-image has a discontinuity along the negative $x$-axis. Grid lines appear to "jump" across this line.
- **Inversion singularity:** `inverseInversion` at $z = (0, 0)$ produces division by zero. The shader guards with `if (dot(z, z) < 1e-8) discard`, leaving the origin pixel uncolored.
