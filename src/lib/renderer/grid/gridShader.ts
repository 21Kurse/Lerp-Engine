/**
 * Vertex shader source for full-screen quad rendering (GLSL ES 3.0)
 */
export const vertexShaderSource = `#version 300 es
precision highp float;

in vec2 a_position;
in vec2 a_texCoord;

out vec2 v_texCoord;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

/**
 * Fragment shader source for grid rendering (GLSL ES 3.0)
 */
export const fragmentShaderSource = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform vec2 u_offset;
uniform float u_scale;
uniform float u_lineWidth;
uniform vec4 u_lineColor;
uniform vec4 u_bgColor;
uniform float u_cellSize;

in vec2 v_texCoord;
out vec4 fragColor;

// Draw grid line with anti-aliasing
float gridLine(float coord, float lineWidth) {
  float d = fract(coord) - 0.5;
  return 1.0 - smoothstep(-lineWidth, lineWidth, abs(d));
}

void main() {
  // Background color
  vec4 color = u_bgColor;

  // Calculate grid position
  vec2 pixelPos = v_texCoord * u_resolution;
  vec2 worldPos = (pixelPos - u_resolution * 0.5) / u_scale;

  // Grid spacing based on cell size
  float gridSize = u_cellSize * u_scale;
  vec2 gridCoord = pixelPos / gridSize;

  // Draw major grid lines
  float majorWidth = max(1.0, u_lineWidth * 2.0);
  float lineX = gridLine(gridCoord.x, majorWidth / u_resolution.x);
  float lineY = gridLine(gridCoord.y, majorWidth / u_resolution.y);

  // Blend grid lines with background
  float gridIntensity = max(lineX, lineY);
  color.rgb = mix(color.rgb, u_lineColor.rgb, gridIntensity * u_lineColor.a);

  fragColor = color;
}
`;

/**
 * Creates and compiles a WebGL shader
 * @param gl - WebGL2 rendering context
 * @param type - Shader type (VERTEX_SHADER or FRAGMENT_SHADER)
 * @param source - Shader source code
 * @returns Compiled shader program
 */
export function createShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to create shader');
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${error}`);
  }

  return shader;
}

/**
 * Creates a shader program from vertex and fragment shaders
 * @param gl - WebGL2 rendering context
 * @param vertexSource - Vertex shader source
 * @param fragmentSource - Fragment shader source
 * @returns Shader program
 */
export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string
): WebGLProgram {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);

  const program = gl.createProgram();
  if (!program) {
    throw new Error('Failed to create program');
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Program link error: ${error}`);
  }

  // Clean up shaders after linking
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  return program;
}

/**
 * Creates the full grid rendering program
 * @param gl - WebGL2 rendering context
 * @returns Shader program for grid rendering
 */
export function createGridProgram(gl: WebGL2RenderingContext): WebGLProgram {
  return createProgram(gl, vertexShaderSource, fragmentShaderSource);
}
