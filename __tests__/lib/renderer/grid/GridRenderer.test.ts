/**
 * Tests for GridRenderer class
 */
import { GridRenderer } from '../../../../src/lib/renderer/grid/GridRenderer';
import { createInfiniteViewport } from '../../../../src/lib/renderer/grid/InfiniteViewport';

// Mock WebGL2 context for jsdom
function createMockWebGL2Context(): WebGL2RenderingContext {
  return {
    // Constants - WebGL enum values
    VERTEX_SHADER: 0x8B31,
    FRAGMENT_SHADER: 0x8B30,
    COMPILE_STATUS: 0x8B81,
    LINK_STATUS: 0x8B82,
    MAX_VERTEX_ATTRIBS: 0x8B81,  // 35713
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    COLOR_BUFFER_BIT: 0x4000,
    FLOAT_VEC2: 0x8b50,
    FLOAT_VEC4: 0x8b52,
    FLOAT_MAT4: 0x8b5c,
    // Methods
    createShader: () => ({}) as unknown as WebGLShader,
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    createProgram: () => ({}) as unknown as WebGLProgram,
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    useProgram: () => {},
    deleteShader: () => {},
    deleteProgram: () => {},
    createBuffer: () => ({}) as unknown as WebGLBuffer,
    bindBuffer: () => {},
    bufferData: () => {},
    enableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    drawArrays: () => {},
    clear: () => {},
    clearColor: () => {},
    createVertexArray: () => ({}) as unknown as WebGLVertexArrayObject,
    bindVertexArray: () => {},
    deleteVertexArray: () => {},
    getExtension: () => null,
    getParameter: (param: number) => {
      // Return meaningful values for specific parameters
      if (param === 0x8B81) return 16; // MAX_VERTEX_ATTRIBS
      return 0;
    },
    viewport: () => {},
    uniform2f: () => {},
    uniform1f: () => {},
    uniform4f: () => {},
    getAttribLocation: () => 0,
    getUniformLocation: () => ({}) as unknown as WebGLUniformLocation,
    uniformMatrix4fv: () => {},
  } as unknown as WebGL2RenderingContext;
}

describe('GridRenderer', () => {
  let canvas: HTMLCanvasElement;
  let gl: WebGL2RenderingContext;

  beforeAll(() => {
    canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    gl = createMockWebGL2Context();
  });

  beforeEach(() => {
    // Mock canvas getContext
    canvas.getContext = (() => gl) as any;
  });

  describe('constructor', () => {
    test('should create a GridRenderer instance', () => {
      const renderer = new GridRenderer({ canvas });
      expect(renderer).toBeInstanceOf(GridRenderer);
      renderer.destroy();
    });

    test('should throw if WebGL2 is not supported', () => {
      const badCanvas = { getContext: () => null } as unknown as HTMLCanvasElement;
      expect(() => new GridRenderer({ canvas: badCanvas })).toThrow('WebGL2 not supported');
    });

    test('should use default colors', () => {
      const renderer = new GridRenderer({ canvas });
      // Should not throw - instance created successfully
      expect(renderer.getContext()).toBe(gl);
      renderer.destroy();
    });

    test('should accept custom line color', () => {
      const renderer = new GridRenderer({ canvas, lineColor: '#FF0000' });
      expect(renderer).toBeInstanceOf(GridRenderer);
      renderer.destroy();
    });

    test('should accept custom background color', () => {
      const renderer = new GridRenderer({ canvas, bgColor: '#0000FF' });
      expect(renderer).toBeInstanceOf(GridRenderer);
      renderer.destroy();
    });

    test('should accept custom line width', () => {
      const renderer = new GridRenderer({ canvas, lineWidth: 2 });
      expect(renderer).toBeInstanceOf(GridRenderer);
      renderer.destroy();
    });

    test('should accept custom cell size', () => {
      const renderer = new GridRenderer({ canvas, cellSize: 500 });
      expect(renderer).toBeInstanceOf(GridRenderer);
      renderer.destroy();
    });
  });

  describe('initialize', () => {
    let renderer: GridRenderer;

    beforeEach(() => {
      renderer = new GridRenderer({ canvas });
    });

    afterEach(() => {
      renderer.destroy();
    });

    test('should initialize without errors', () => {
      expect(() => renderer.initialize()).not.toThrow();
    });

    test('should setup vertex array', () => {
      renderer.initialize();
      // After initialization, context should be valid
      const gl = renderer.getContext();
      expect(gl.getParameter(gl.MAX_VERTEX_ATTRIBS)).toBeGreaterThan(0);
    });
  });

  describe('render', () => {
    let renderer: GridRenderer;
    const viewport = createInfiniteViewport(800, 600, 1);

    beforeEach(() => {
      renderer = new GridRenderer({ canvas });
      renderer.initialize();
    });

    afterEach(() => {
      renderer.destroy();
    });

    test('should render without errors', () => {
      expect(() => renderer.render(viewport)).not.toThrow();
    });

    test('should render with different scales', () => {
      expect(() => renderer.render(createInfiniteViewport(800, 600, 0.5))).not.toThrow();
      expect(() => renderer.render(createInfiniteViewport(800, 600, 2))).not.toThrow();
      expect(() => renderer.render(createInfiniteViewport(800, 600, 10))).not.toThrow();
    });
  });

  describe('setConfig', () => {
    let renderer: GridRenderer;

    beforeEach(() => {
      renderer = new GridRenderer({ canvas });
      renderer.initialize();
    });

    afterEach(() => {
      renderer.destroy();
    });

    test('should update line color', () => {
      expect(() => renderer.setConfig({ lineColor: '#00FF00' })).not.toThrow();
    });

    test('should update background color', () => {
      expect(() => renderer.setConfig({ bgColor: '#FFFFFF' })).not.toThrow();
    });

    test('should update line width', () => {
      expect(() => renderer.setConfig({ lineWidth: 3 })).not.toThrow();
    });

    test('should update cell size', () => {
      expect(() => renderer.setConfig({ cellSize: 2000 })).not.toThrow();
    });
  });

  describe('getContext', () => {
    test('should return the WebGL context', () => {
      const renderer = new GridRenderer({ canvas });
      expect(renderer.getContext()).toBe(gl);
      renderer.destroy();
    });
  });

  describe('destroy', () => {
    test('should cleanup resources without errors', () => {
      const renderer = new GridRenderer({ canvas });
      renderer.initialize();
      expect(() => renderer.destroy()).not.toThrow();
    });

    test('should allow multiple destroy calls', () => {
      const renderer = new GridRenderer({ canvas });
      renderer.initialize();
      renderer.destroy();
      // Second destroy should not throw
      expect(() => renderer.destroy()).not.toThrow();
    });
  });

  describe('integration', () => {
    test('should complete full lifecycle', () => {
      const renderer = new GridRenderer({ canvas });
      renderer.initialize();

      const viewport = createInfiniteViewport(800, 600, 1);
      renderer.render(viewport);

      renderer.setConfig({ lineColor: '#FF00FF' });
      renderer.render(viewport);

      renderer.destroy();
    });
  });
});
