/**
 * Tests for SpanShading - Semi-transparent Plane Visualization
 */
import {
  SpanShading,
  createSpanShading,
  SpanConfig,
  SpanResult,
} from '../../../src/features/visualizers/SpanShading';

// Mock canvas for Node environment
class MockCanvas {
  width: number = 800;
  height: number = 600;
  private ctx: MockCanvasContext;

  constructor() {
    this.ctx = new MockCanvasContext();
  }

  getContext() {
    return this.ctx;
  }
}

class MockCanvasContext {
  strokeStyle: string = '';
  fillStyle: string = '';
  lineWidth: number = 1;
  font: string = '';
  textAlign: string = 'start';

  beginPath() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  fill() {}
  clearRect() {}
  fillRect() {}
  closePath() {}
  fillText() {}
}

describe('SpanShading', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(span).toBeInstanceOf(SpanShading);
  });

  test('should create via factory function', () => {
    const factorySpan = createSpanShading(canvas as unknown as HTMLCanvasElement);
    expect(factorySpan).toBeInstanceOf(SpanShading);
  });

  test('should initialize with default vectors', () => {
    const result = span.getResult();
    expect(result.v1).toBeDefined();
    expect(result.v2).toBeDefined();
  });
});

describe('setVectors', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should set new vectors', () => {
    span.setVectors({ x: 2, y: 0 }, { x: 0, y: 2 });
    const result = span.getResult();
    expect(result.v1.x).toBe(2);
    expect(result.v1.y).toBe(0);
    expect(result.v2.x).toBe(0);
    expect(result.v2.y).toBe(2);
  });
});

describe('getResult', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should return span result with all properties', () => {
    const result = span.getResult();

    expect(result).toHaveProperty('v1');
    expect(result).toHaveProperty('v2');
    expect(result).toHaveProperty('area');
    expect(result).toHaveProperty('isLinearlyIndependent');
  });

  test('should calculate area for orthogonal vectors', () => {
    span.setVectors({ x: 1, y: 0 }, { x: 0, y: 1 });
    const result = span.getResult();
    expect(result.area).toBe(1);
  });

  test('should calculate area for scaled vectors', () => {
    span.setVectors({ x: 2, y: 0 }, { x: 0, y: 3 });
    const result = span.getResult();
    expect(result.area).toBe(6);
  });

  test('should detect linearly independent vectors', () => {
    span.setVectors({ x: 1, y: 0 }, { x: 0, y: 1 });
    const result = span.getResult();
    expect(result.isLinearlyIndependent).toBe(true);
  });

  test('should detect linearly dependent vectors', () => {
    // Parallel vectors
    span.setVectors({ x: 1, y: 1 }, { x: 2, y: 2 });
    const result = span.getResult();
    expect(result.isLinearlyIndependent).toBe(false);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => span.render()).not.toThrow();
  });

  test('should render with span hidden', () => {
    span.setConfig({ showSpan: false });
    expect(() => span.render()).not.toThrow();
  });

  test('should render with vectors hidden', () => {
    span.setConfig({ showVectors: false });
    expect(() => span.render()).not.toThrow();
  });

  test('should render with grid hidden', () => {
    span.setConfig({ showGrid: false });
    expect(() => span.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    span.setConfig({
      vectorColor1: '#ff0000',
      vectorColor2: '#00ff00',
      spanColor: '#0000ff',
      spanOpacity: 0.5,
    });

    const config = span.getConfig();
    expect(config.vectorColor1).toBe('#ff0000');
    expect(config.vectorColor2).toBe('#00ff00');
    expect(config.spanColor).toBe('#0000ff');
    expect(config.spanOpacity).toBe(0.5);
  });

  test('should partial update configuration', () => {
    span.setConfig({ showLabels: false });
    const config = span.getConfig();
    expect(config.showLabels).toBe(false);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = span.getConfig();

    expect(config).toHaveProperty('showVectors');
    expect(config).toHaveProperty('showSpan');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('spanOpacity');
  });
});

describe('SpanConfig interface', () => {
  test('should support all configuration options', () => {
    const config: SpanConfig = {
      showVectors: true,
      showSpan: true,
      showGrid: true,
      vectorColor1: '#e74c3c',
      vectorColor2: '#3498db',
      spanColor: '#9b59b6',
      gridColor: '#eee',
      spanOpacity: 0.4,
      showLabels: true,
      fontSize: 16,
    };

    expect(config.showVectors).toBe(true);
    expect(config.spanOpacity).toBe(0.4);
  });
});

describe('SpanResult interface', () => {
  test('should contain all required properties', () => {
    const result: SpanResult = {
      v1: { x: 1, y: 0 },
      v2: { x: 0, y: 1 },
      area: 1,
      isLinearlyIndependent: true,
    };

    expect(result.v1.x).toBe(1);
    expect(result.v2.y).toBe(1);
    expect(result.area).toBe(1);
    expect(result.isLinearlyIndependent).toBe(true);
  });
});

describe('area calculation', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should calculate area for unit square', () => {
    span.setVectors({ x: 1, y: 0 }, { x: 0, y: 1 });
    expect(span.getResult().area).toBe(1);
  });

  test('should calculate area for rectangle', () => {
    span.setVectors({ x: 4, y: 0 }, { x: 0, y: 3 });
    expect(span.getResult().area).toBe(12);
  });

  test('should calculate area for parallelogram', () => {
    span.setVectors({ x: 2, y: 0 }, { x: 1, y: 2 });
    expect(span.getResult().area).toBe(4);
  });

  test('should handle negative coordinates', () => {
    span.setVectors({ x: -1, y: 0 }, { x: 0, y: -1 });
    expect(span.getResult().area).toBe(1);
  });
});

describe('linear independence', () => {
  let canvas: MockCanvas;
  let span: SpanShading;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    span = new SpanShading(canvas as unknown as HTMLCanvasElement);
  });

  test('should detect orthogonal vectors as independent', () => {
    span.setVectors({ x: 1, y: 0 }, { x: 0, y: 1 });
    expect(span.getResult().isLinearlyIndependent).toBe(true);
  });

  test('should detect non-orthogonal independent vectors', () => {
    span.setVectors({ x: 1, y: 0 }, { x: 1, y: 1 });
    expect(span.getResult().isLinearlyIndependent).toBe(true);
  });

  test('should detect parallel vectors as dependent', () => {
    span.setVectors({ x: 1, y: 1 }, { x: 2, y: 2 });
    expect(span.getResult().isLinearlyIndependent).toBe(false);
  });

  test('should detect zero vector as dependent', () => {
    span.setVectors({ x: 0, y: 0 }, { x: 1, y: 1 });
    expect(span.getResult().isLinearlyIndependent).toBe(false);
  });
});