import { createGridProgram, vertexShaderSource, fragmentShaderSource } from './gridShader';
import { hexToVec4 } from './hexToVec4';
import { niceStep } from './niceStep';

/**
 * Configuration for the GridRenderer
 */
export interface GridRendererConfig {
  canvas: HTMLCanvasElement;
  lineColor?: string;
  bgColor?: string;
  lineWidth?: number;
  cellSize?: number;
}

/**
 * Uniform locations for the grid shader program
 */
interface UniformLocations {
  resolution: WebGLUniformLocation;
  offset: WebGLUniformLocation;
  scale: WebGLUniformLocation;
  lineWidth: WebGLUniformLocation;
  lineColor: WebGLUniformLocation;
  bgColor: WebGLUniformLocation;
  cellSize: WebGLUniformLocation;
  minorStep: WebGLUniformLocation;
  mappingType: WebGLUniformLocation;
  t: WebGLUniformLocation;
}

/**
 * WebGL2 grid renderer using shader-based rendering
 */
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

    if (!gl) {
      throw new Error('WebGL2 not supported');
    }

    this.gl = gl;
    this.program = createGridProgram(gl);
    this.vertexArray = gl.createVertexArray();
  }

  /**
   * Initialize the renderer and setup buffers
   */
  public initialize(): void {
    const gl = this.gl;

    // Bind vertex array
    gl.bindVertexArray(this.vertexArray);

    // Create full-screen quad vertices
    const vertices = new Float32Array([
      // Position   // TexCoord
      -1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, -1, 1, 0, 1, 1, -1, 1, 0, 1, 1, 1, 1,
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    // Position attribute (2 floats, stride = 4 floats * 4 bytes = 16, offset = 0)
    const positionLoc = gl.getAttribLocation(this.program, 'a_position');
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 16, 0);

    // TexCoord attribute (2 floats, stride = 16, offset = 8 bytes after position)
    const texCoordLoc = gl.getAttribLocation(this.program, 'a_texCoord');
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 16, 8);

    // Cache uniform locations
    this.uniforms = {
      resolution: gl.getUniformLocation(this.program, 'u_resolution')!,
      offset: gl.getUniformLocation(this.program, 'u_offset')!,
      scale: gl.getUniformLocation(this.program, 'u_scale')!,
      lineWidth: gl.getUniformLocation(this.program, 'u_lineWidth')!,
      lineColor: gl.getUniformLocation(this.program, 'u_lineColor')!,
      bgColor: gl.getUniformLocation(this.program, 'u_bgColor')!,
      cellSize: gl.getUniformLocation(this.program, 'u_cellSize')!,
      minorStep: gl.getUniformLocation(this.program, 'u_minorStep')!,
      mappingType: gl.getUniformLocation(this.program, 'u_mapping_type')!,
      t: gl.getUniformLocation(this.program, 'u_t')!,
    };

    gl.bindVertexArray(null);
  }

  /**
   * Render the grid to the canvas
   * @param viewport - Current viewport state
   * @param mappingType - Conformal mapping type (0=None, 1=Square, 2=Exp, 3=Invert)
   * @param t - Interpolation factor [0, 1]
   */
  public render(
    viewport: { originX: number; originY: number; scale: number },
    mappingType: number = 0,
    t: number = 0
  ): void {
    const gl = this.gl;
    const { uniforms } = this;

    if (!uniforms) {
      return;
    }

    // Ensure WebGL viewport matches the current canvas size
    gl.viewport(0, 0, this.config.canvas.width, this.config.canvas.height);

    // Clear canvas with configured background color
    const clearColor = hexToVec4(this.config.bgColor);
    gl.clearColor(clearColor[0], clearColor[1], clearColor[2], clearColor[3]);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Use program
    gl.useProgram(this.program);

    // DPR factor: canvas dimensions are in physical pixels, viewport offset is in CSS pixels
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1;

    // Set uniforms
    gl.uniform2f(uniforms.resolution, this.config.canvas.width, this.config.canvas.height);
    gl.uniform2f(uniforms.offset, viewport.originX * dpr, viewport.originY * dpr);

    gl.uniform1f(uniforms.scale, viewport.scale * dpr);
    gl.uniform1f(uniforms.lineWidth, this.config.lineWidth);

    const lineColor = hexToVec4(this.config.lineColor);
    gl.uniform4f(uniforms.lineColor, lineColor[0], lineColor[1], lineColor[2], lineColor[3]);

    const bgColor = hexToVec4(this.config.bgColor);
    gl.uniform4f(uniforms.bgColor, bgColor[0], bgColor[1], bgColor[2], bgColor[3]);

    // Set conformal mapping uniforms
    gl.uniform1i(uniforms.mappingType, mappingType);
    gl.uniform1f(uniforms.t, t);

    // Calculate step sizes
    const majorStep = niceStep(viewport.scale, 100);
    const magnitude = Math.pow(10, Math.floor(Math.log10(majorStep)));
    const normalized = Math.round(majorStep / magnitude);
    const subdivisions = normalized === 2 ? 4 : 5;
    const minorStep = majorStep / subdivisions;

    gl.uniform1f(uniforms.cellSize, majorStep);
    gl.uniform1f(uniforms.minorStep, minorStep);

    // Draw
    gl.bindVertexArray(this.vertexArray);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  /**
   * Update renderer configuration
   */
  public setConfig(config: Partial<GridRendererConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get the WebGL context
   */
  public getContext(): WebGL2RenderingContext {
    return this.gl;
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    const gl = this.gl;

    if (this.vertexArray) {
      gl.deleteVertexArray(this.vertexArray);
      this.vertexArray = null;
    }

    gl.deleteProgram(this.program);
  }
}
