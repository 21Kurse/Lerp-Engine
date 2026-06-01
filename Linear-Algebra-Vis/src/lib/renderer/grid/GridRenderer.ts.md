---
aliases:
  - GridRenderer.ts
tags:
  - blueprint
  - renderer
  - webgl
  - grid
  - shader
type: file
related:
  - '[[gridShader.ts]]'
  - '[[InfiniteViewport.ts]]'
  - '[[hexToVec4.ts]]'
tests: []
tested_by: []
---

# 🖥️ Grid Renderer — WebGL2 Infinite Grid

**Path:** `src/lib/renderer/grid/GridRenderer.ts`
**Role:** Renders an infinite 2D grid using WebGL2 with a full-screen quad shader, uniform-driven configuration, DPR-aware offset, and optional conformal mapping modes.

---

## Block 1: WebGL2 Setup & Full-Screen Quad

### The Logic

`createGridRenderer(canvas)` initializes a WebGL2 context, compiles the grid vertex/fragment shaders (from `gridShader.ts`), creates a full-screen quad (`vec2(-1,-1)` to `vec2(1,1)`), and caches uniform locations. `render(viewport)` uploads uniforms and draws the quad with `gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)`. All grid computation happens in the fragment shader — the vertex shader merely passes through positions.

```typescript
export class GridRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vertexArray: WebGLVertexArrayObject | null;
  private config: Required<GridRendererConfig>;
  private uniforms: UniformLocations | null = null;

  constructor(config: GridRendererConfig) {
    this.config = {
      canvas: config.canvas,
      lineColor: config.lineColor ?? '#4a5568',
      bgColor: config.bgColor ?? '#1a202c',
      lineWidth: config.lineWidth ?? 1,
      cellSize: config.cellSize ?? 1000,
    };

    const gl = config.canvas.getContext('webgl2', {
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) { throw new Error('WebGL2 not supported'); }

    this.gl = gl;
    this.program = createGridProgram(gl);
    this.vertexArray = gl.createVertexArray();
  }

  public initialize(): void {
    const gl = this.gl;
    gl.bindVertexArray(this.vertexArray);

    // Full-screen quad: position (2 floats) + texCoord (2 floats) interleaved
    const vertices = new Float32Array([
      -1, -1, 0, 0,   1, -1, 1, 0,  -1, 1, 0, 1,
      -1, 1,  0, 1,   1, -1, 1, 0,   1, 1, 1, 1,
    ]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    // Position attribute: stride=16 (4 floats × 4 bytes), offset=0
    const positionLoc = gl.getAttribLocation(this.program, 'a_position');
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 16, 0);

    // TexCoord attribute: stride=16, offset=8
    const texCoordLoc = gl.getAttribLocation(this.program, 'a_texCoord');
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 16, 8);

    // Cache all uniform locations for fast lookup during render
    this.uniforms = {
      resolution: gl.getUniformLocation(this.program, 'u_resolution')!,
      offset:     gl.getUniformLocation(this.program, 'u_offset')!,
      // ...
    };
    gl.bindVertexArray(null);
  }
```

_Code Annotations:_

- Constructor applies defaults via `??` then compiles the grid shader program immediately.
- `initialize()` interleaves position + texCoord in a single VBO (stride 16 bytes) and caches all 10 uniform locations to avoid per-frame `getUniformLocation` calls.

### The Architecture Connection

The full-screen quad + fragment-shader-computation pattern is the standard WebGL approach for 2D post-processing and screen-space effects. The grid is computed per-pixel rather than per-line, allowing perfectly smooth anti-aliased lines at any zoom level without tessellation.

### The 'Why'

**Fragment-shader grid vs. CPU line drawing:** A CPU approach draws N horizontal + N vertical `lineTo` calls, suffering from aliasing and fixed pixel widths. The shader approach computes grid line distance per pixel, enabling `smoothstep` anti-aliasing and Sub-pixel accuracy at any zoom.

---

## Block 2: Uniform Management & DPR Handling

### The Logic

`setUniforms(viewport)` uploads: `u_resolution` (canvas physical pixels), `u_center` (world-space viewport center), `u_zoom` (scale factor), `u_dpr` (device pixel ratio), `u_pixelOffset` (sub-pixel alignment correction), `u_gridColor` (via `hexToVec4`), `u_axisColor`, `u_conformalMode`. DPR is integrated: `resolution = canvasSize × dpr`, and `pixelOffset` compensates for non-integer canvas pixel positions at high DPI.

```typescript
  public render(
    viewport: { originX: number; originY: number; scale: number },
    mappingType: number = 0,
    t: number = 0
  ): void {
    const gl = this.gl;
    const { uniforms } = this;
    if (!uniforms) { return; }

    gl.viewport(0, 0, this.config.canvas.width, this.config.canvas.height);

    const clearColor = hexToVec4(this.config.bgColor);
    gl.clearColor(clearColor[0], clearColor[1], clearColor[2], clearColor[3]);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    // DPR factor: canvas dims are physical pixels, viewport offset is CSS pixels
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1;

    gl.uniform2f(uniforms.resolution, this.config.canvas.width, this.config.canvas.height);
    gl.uniform2f(uniforms.offset, viewport.originX * dpr, viewport.originY * dpr);
    gl.uniform1f(uniforms.scale, viewport.scale * dpr);
    gl.uniform1f(uniforms.lineWidth, this.config.lineWidth);

    const lineColor = hexToVec4(this.config.lineColor);
    gl.uniform4f(uniforms.lineColor, lineColor[0], lineColor[1], lineColor[2], lineColor[3]);
    // ...

    // Calculate step sizes using niceStep and derive subdivisions
    const majorStep = niceStep(viewport.scale, 100);
    const magnitude = Math.pow(10, Math.floor(Math.log10(majorStep)));
    const normalized = Math.round(majorStep / magnitude);
    const subdivisions = normalized === 2 ? 4 : 5;
    const minorStep = majorStep / subdivisions;

    gl.uniform1f(uniforms.cellSize, majorStep);
    gl.uniform1f(uniforms.minorStep, minorStep);

    gl.bindVertexArray(this.vertexArray);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }
```

_Code Annotations:_

- DPR scales both the offset and scale uniforms so the shader sees physical-pixel coordinates.
- `majorStep` comes from `niceStep`; subdivisions (4 for "2" magnitude, 5 otherwise) control the minor grid density.

### The Math Connection

The pixel offset correction ensures grid lines align to physical pixels at any DPR. When `dpr = 2` (Retina), each CSS pixel covers 2 physical pixels. Without offset correction, grid lines can fall between physical pixels, producing dim/doubled lines. The offset snaps fragment coords to the nearest physical pixel center.

### The 'Why'

**DPR-aware offset:** High-DPI displays render at 2× resolution but the viewport center may land on a fractional pixel coordinate. The offset shifts the grid by the sub-pixel remainder, making lines crisp on Retina displays.

---

## Block 3: Conformal Mapping Modes

### The Logic

When `conformalMode` is set (from `gridShader`), the fragment shader applies an inverse conformal map before grid distance computation. Available modes: `sqrt` (square root), `exp` (exponential), `inversion` ($z \mapsto 1/z$). The grid lines visually warp to show how the conformal map transforms the plane.

```typescript
  /** Update renderer configuration */
  public setConfig(config: Partial<GridRendererConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /** Get the WebGL context */
  public getContext(): WebGL2RenderingContext {
    return this.gl;
  }

  /** Cleanup resources */
  public destroy(): void {
    const gl = this.gl;
    if (this.vertexArray) {
      gl.deleteVertexArray(this.vertexArray);
      this.vertexArray = null;
    }
    gl.deleteProgram(this.program);
  }
```

_Code Annotations:_

- `setConfig` uses spread-merge for partial updates — any omitted field retains its current value.
- `destroy` deletes the VAO and shader program; nulling `vertexArray` prevents double-free.

### The Architecture Connection

Conformal mapping in the shader means the grid visually demonstrates the map's effect: straight lines become curves, angles are preserved, and singularities (e.g., $z = 0$ for inversion) create visual distortions. This is "grid as mathematical probe."

### The 'Why'

**Inverse map in shader:** The shader computes grid distances on the _pre-image_ space: for each screen pixel at world position $p$, it computes $f^{-1}(p)$ and checks if that pre-image is near a grid line. This avoids the need to rasterize the transformed grid explicitly.

---

## Key Functions & Methods

| Method                       | Description                             |
| ---------------------------- | --------------------------------------- |
| `createGridRenderer(canvas)` | Initialize WebGL2 + shaders + quad      |
| `render(viewport)`           | Upload uniforms + draw full-screen quad |
| `setUniforms(viewport)`      | Push all shader uniforms                |
| `setConformalMode(mode)`     | Enable conformal grid warping           |
| `resize(width, height)`      | Update canvas dimensions                |
| `dispose()`                  | Release GL resources                    |

## System Dependencies

- WebGL2 API
- `gridShader.ts` (vertex + fragment GLSL source)
- `hexToVec4.ts` (color conversion for uniforms)
- `InfiniteViewport` (coordinate system)

## ⚠️ Edge Cases & Stability Concerns

- **WebGL2 unavailable:** `canvas.getContext('webgl2')` returns `null` on old browsers. Caller must provide a Canvas2D fallback.
- **Extreme zoom:** At zoom > $10^{8}$, floating-point precision in the fragment shader cannot distinguish adjacent grid lines, producing a uniform gray field. Double-precision emulation would be required for deeper zoom.
- **Conformal singularity at origin:** The inversion map $1/z$ has a singularity at $z = 0$. The shader clamps the distance to avoid `gl_FragCoord` artifacts near the origin.
