/**
 * Vertex shader source for full-screen quad rendering (GLSL ES 3.0)
 */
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

/**
 * Fragment shader source for grid rendering (GLSL ES 3.0)
 */
export const fragmentShaderSource = [
  '#version 300 es',
  'precision highp float;',
  '',
  'uniform vec2 u_resolution;',
  'uniform vec2 u_offset;',
  'uniform float u_scale;',
  'uniform float u_lineWidth;',
  'uniform vec4 u_lineColor;',
  'uniform vec4 u_bgColor;',
  'uniform float u_cellSize;',
  'uniform float u_minorStep;',
  'uniform int u_mapping_type;',
  'uniform float u_t;',
  '',
  'in vec2 v_texCoord;',
  'out vec4 fragColor;',
  '',
  '// Calculate distance to nearest grid line (handles negative coordinates)',
  'float gridLine(float worldPos, float stepSize) {',
  '  float pos = abs(worldPos);',
  '  float dist = mod(pos, stepSize);',
  '  return min(dist, stepSize - dist);',
  '}',
  '',
  '// Inverse complex mappings',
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
  '',
  'void main() {',
  '  // Convert texture coord to pixel position (flip Y to match screen coords)',
  '  vec2 pixelPos = vec2(v_texCoord.x, 1.0 - v_texCoord.y) * u_resolution;',
  '  ',
  '  // Calculate world position relative to viewport offset',
  '  // u_offset is where world (0,0) appears in pixel coordinates',
  '  vec2 worldPos = (pixelPos - u_offset) / u_scale;',
  '',
  '  // Apply conformal mapping inverse if active',
  '  vec2 mathPos = worldPos;',
  '  if (u_mapping_type == 1) {',
  '    mathPos = mix(worldPos, inverse_square(worldPos), u_t);',
  '  } else if (u_mapping_type == 2) {',
  '    mathPos = mix(worldPos, inverse_exp(worldPos), u_t);',
  '  } else if (u_mapping_type == 3) {',
  '    mathPos = mix(worldPos, inverse_invert(worldPos), u_t);',
  '  }',
  '',
  '  // Grid line widths in world units',
  '  float minorWidth = 2.0 / u_scale;',
  '  float majorWidth = 3.0 / u_scale;',
  '',
  '  // Minor grid lines',
  '  float distXMinor = gridLine(mathPos.x, u_minorStep);',
  '  float distYMinor = gridLine(mathPos.y, u_minorStep);',
  '  float minorX = smoothstep(0.0, minorWidth, distXMinor);',
  '  float minorY = smoothstep(0.0, minorWidth, distYMinor);',
  '  float minorIntensity = max(1.0 - minorX, 1.0 - minorY) * 0.75;',
  '',
  '  // Major grid lines',
  '  float distXMajor = gridLine(mathPos.x, u_cellSize);',
  '  float distYMajor = gridLine(mathPos.y, u_cellSize);',
  '  float majorX = smoothstep(0.0, majorWidth, distXMajor);',
  '  float majorY = smoothstep(0.0, majorWidth, distYMajor);',
  '  float majorIntensity = max(1.0 - majorX, 1.0 - majorY) * 1.5;',
  '',
  '  // Combine intensities - major lines override minor',
  '  float finalIntensity = clamp(max(minorIntensity, majorIntensity), 0.0, 1.0);',
  '',
  '  // Mix background and line colors',
  '  vec4 color = u_bgColor;',
  '  color.rgb = mix(color.rgb, u_lineColor.rgb, finalIntensity);',
  '',
  '  fragColor = color;',
  '}',
].join('\n');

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

export function createGridProgram(gl: WebGL2RenderingContext): WebGLProgram {
  return createProgram(gl, vertexShaderSource, fragmentShaderSource);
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

/**
 * Extended fragment shader for instanced rendering (GLSL ES 3.0)
 */
export const instancedFragmentShaderSource = [
  '#version 300 es',
  'precision highp float;',
  '',
  'in vec2 v_start;',
  'in vec2 v_end;',
  'in vec4 v_color;',
  'in float v_headSize;',
  'in float v_dashed;',
  'out vec4 fragColor;',
  '',
  'uniform vec2 u_resolution;',
  '',
  'void main() {',
  '  // Calculate distance to line segment for anti-aliasing',
  '  vec2 line = v_end - v_start;',
  '  float lineLength = length(line);',
  '  vec2 lineDir = line / lineLength;',
  '  float dist = 0.0;',
  '',
  '  // Apply anti-antialiasing',
  '  float alpha = 1.0 - smoothstep(0.0, 1.0, dist);',
  '  fragColor = vec4(v_color.rgb, v_color.a * alpha);',
  '}'
].join('\n');

// Instanced vertex shader for lines/arrow rendering
export const instancedVertexShaderSource = [
  '#version 300 es',
  'precision highp float;',
  '',
  'in vec2 a_quadPos;',  // quad corner (0,0) to (1,1)
  'in vec2 instance_tail;',
  'in vec2 instance_head;',
  'in vec4 instance_color;',
  'in float instance_headSize;',
  'in float instance_dashed;',
  '',
  'uniform vec2 u_resolution;',
  'uniform vec2 u_offset;',
  'uniform float u_scale;',
  '',
  'out vec2 v_start;',
  'out vec2 v_end;',
  'out vec4 v_color;',
  'out float v_headSize;',
  'out float v_dashed;',
  'out float v_labelOffset;',
  '',
  'void main() {',
  '  // Each instance draws a line with arrowhead as a quad + triangle',
  '  vec2 pos = mix(instance_tail, instance_head, a_quadPos.x);',
  '  gl_Position.xy = (pos * u_scale) + u_offset;',
  '  gl_Position.z = 0.0;',
  '  gl_Position.w = 1.0;',
  '',
  '  v_start = instance_tail;',
  '  v_end = instance_head;',
  '  v_color = instance_color;',
  '  v_headSize = instance_headSize;',
  '  v_dashed = instance_dashed;',
  '  v_labelOffset = 0.0;', // labelOffset not defined in this context
  '}'
].join('\n');

export function createInstancedProgram(gl: WebGL2RenderingContext): WebGLProgram {
  return createProgram(gl, instancedVertexShaderSource, instancedFragmentShaderSource);
}
