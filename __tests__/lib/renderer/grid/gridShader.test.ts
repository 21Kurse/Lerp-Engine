/**
 * Tests for gridShader module
 */
import {
  createShader,
  createProgram,
  vertexShaderSource,
  fragmentShaderSource,
} from '../../../../src/lib/renderer/grid/gridShader';

// Mock WebGL2 context for jsdom
function createMockWebGL2Context(): WebGL2RenderingContext {
  const shaders = new Map<number, { source: string; compiled: boolean }>();
  const programs = new Map<number, { linked: boolean }>();
  let shaderId = 0;
  let programId = 0;

  const COMPILE_STATUS = 0x8b81;
  const LINK_STATUS = 0x8b82;

  return {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS,
    LINK_STATUS,
    createShader: function () {
      const id = shaderId++;
      shaders.set(id, { source: '', compiled: false });
      return { __id: id } as unknown as WebGLShader;
    },
    shaderSource: function (_shader: WebGLShader, _source: string) {
      const s = shaders.get((_shader as any).__id);
      if (s) s.source = _source;
    },
    compileShader: function (_shader: WebGLShader) {
      const s = shaders.get((_shader as any).__id);
      if (s) s.compiled = true;
    },
    getShaderParameter: function (_shader: WebGLShader, param: number) {
      const s = shaders.get((_shader as any).__id);
      if (param === COMPILE_STATUS) return s?.compiled;
      return true;
    },
    getShaderInfoLog: () => '',
    createProgram: function () {
      const id = programId++;
      programs.set(id, { linked: false });
      return { __id: id } as unknown as WebGLProgram;
    },
    attachShader: () => {},
    linkProgram: function (_program: WebGLProgram) {
      const p = programs.get((_program as any).__id);
      if (p) p.linked = true;
    },
    getProgramParameter: function (_program: WebGLProgram, param: number) {
      const p = programs.get((_program as any).__id);
      if (param === LINK_STATUS) return p?.linked;
      return true;
    },
    getProgramInfoLog: () => '',
    useProgram: () => {},
    deleteShader: () => {},
    deleteProgram: () => {},
  } as unknown as WebGL2RenderingContext;
}

describe('gridShader', () => {
  let gl: WebGL2RenderingContext;

  beforeAll(() => {
    gl = createMockWebGL2Context();
  });

  describe('vertexShaderSource', () => {
    test('should be a string', () => {
      expect(typeof vertexShaderSource).toBe('string');
    });

    test('should contain GLSL ES 3.0 version directive', () => {
      expect(vertexShaderSource).toContain('#version 300 es');
    });

    test('should define a_position input', () => {
      expect(vertexShaderSource).toContain('in vec2 a_position');
    });

    test('should define a_texCoord input', () => {
      expect(vertexShaderSource).toContain('in vec2 a_texCoord');
    });

    test('should define v_texCoord output', () => {
      expect(vertexShaderSource).toContain('out vec2 v_texCoord');
    });

    test('should assign texture coord to output', () => {
      expect(vertexShaderSource).toContain('v_texCoord = a_texCoord');
    });
  });

  describe('fragmentShaderSource', () => {
    test('should be a string', () => {
      expect(typeof fragmentShaderSource).toBe('string');
    });

    test('should contain GLSL ES 3.0 version directive', () => {
      expect(fragmentShaderSource).toContain('#version 300 es');
    });

    test('should define resolution uniform', () => {
      expect(fragmentShaderSource).toContain('uniform vec2 u_resolution');
    });

    test('should define scale uniform', () => {
      expect(fragmentShaderSource).toContain('uniform float u_scale');
    });

    test('should define lineColor uniform', () => {
      expect(fragmentShaderSource).toContain('uniform vec4 u_lineColor');
    });

    test('should define bgColor uniform', () => {
      expect(fragmentShaderSource).toContain('uniform vec4 u_bgColor');
    });

    test('should define fragColor output', () => {
      expect(fragmentShaderSource).toContain('out vec4 fragColor');
    });
  });

  describe('createShader', () => {
    test('should create a vertex shader', () => {
      const shader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
      expect(shader).toBeDefined();
      expect(typeof shader).toBe('object');
      gl.deleteShader(shader);
    });

    test('should create a fragment shader', () => {
      const shader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
      expect(shader).toBeDefined();
      expect(typeof shader).toBe('object');
      gl.deleteShader(shader);
    });
  });

  describe('createProgram', () => {
    test('should create a program from vertex and fragment shaders', () => {
      const program = createProgram(gl, vertexShaderSource, fragmentShaderSource);
      expect(program).toBeDefined();
      expect(typeof program).toBe('object');
      gl.deleteProgram(program);
    });
  });
});
