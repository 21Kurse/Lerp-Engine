import {
  createGridProgram,
  vertexShaderSource,
  fragmentShaderSource,
} from './gridShader';
import { hexToVec4 } from './hexToVec4';
import { InfiniteViewport } from './InfiniteViewport';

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
      -1, -1, 0, 0,
       1, -1, 1, 0,
      -1,  1, 0, 1,
      -1,  1, 0, 1,
       1, -1, 1, 0,
       1,  1, 1, 1,
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    // Position attribute
    const positionLoc = gl.getAttribLocation(this.program, 'a_position');
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 20, 0);

    // TexCoord attribute
    const texCoordLoc = gl.getAttribLocation(this.program, 'a_texCoord');
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 20, 16);

    // Cache uniform locations
    this.uniforms = {
      resolution: gl.getUniformLocation(this.program, 'u_resolution')!,
      offset: gl.getUniformLocation(this.program, 'u_offset')!,
      scale: gl.getUniformLocation(this.program, 'u_scale')!,
      lineWidth: gl.getUniformLocation(this.program, 'u_lineWidth')!,
      lineColor: gl.getUniformLocation(this.program, 'u_lineColor')!,
      bgColor: gl.getUniformLocation(this.program, 'u_bgColor')!,
      cellSize: gl.getUniformLocation(this.program, 'u_cellSize')!,
    };

    gl.bindVertexArray(null);
  }

  /**
   * Render the grid to the canvas
   * @param viewport - Current viewport state
   */
  public render(viewport: InfiniteViewport): void {
    const gl = this.gl;
    const { uniforms } = this;

    if (!uniforms) {
      return;
    }

    // Clear canvas
    gl.clearColor(0.0625, 0.078, 0.102, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Use program
    gl.useProgram(this.program);

    // Set uniforms
    gl.uniform2f(uniforms.resolution, this.config.canvas.width, this.config.canvas.height);
    gl.uniform2f(uniforms.offset, 0, 0);
    gl.uniform1f(uniforms.scale, viewport.scale);
    gl.uniform1f(uniforms.lineWidth, this.config.lineWidth);

    const lineColor = hexToVec4(this.config.lineColor);
    gl.uniform4f(uniforms.lineColor, lineColor[0], lineColor[1], lineColor[2], lineColor[3]);

    const bgColor = hexToVec4(this.config.bgColor);
    gl.uniform4f(uniforms.bgColor, bgColor[0], bgColor[1], bgColor[2], bgColor[3]);

    gl.uniform1f(uniforms.cellSize, this.config.cellSize);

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
