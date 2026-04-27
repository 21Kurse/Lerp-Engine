/**
 * Tests for ComplexPlane - Argand Plane Visualization
 */
import {
  ComplexPlane,
  createComplexPlane,
  ComplexConfig,
  ComplexPoint,
  ComplexResult,
} from '../../../src/features/visualizers/ComplexPlane';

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
  globalAlpha: number = 1;

  beginPath() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  fill() {}
  clearRect() {}
  fillRect() {}
  closePath() {}
  fillText() {}
  arc() {}
}

describe('ComplexPlane', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(plane).toBeInstanceOf(ComplexPlane);
  });

  test('should create via factory function', () => {
    const factoryPlane = createComplexPlane(canvas as unknown as HTMLCanvasElement);
    expect(factoryPlane).toBeInstanceOf(ComplexPlane);
  });

  test('should start with empty points', () => {
    const result = plane.getPointResult(0);
    expect(result).toBeNull();
  });
});

describe('addPoint', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should add complex point', () => {
    plane.addPoint(3, 4);
    const result = plane.getPointResult(0);
    expect(result).toBeDefined();
  });

  test('should add point with label', () => {
    plane.addPoint(1, 1, 'z₁');
    const result = plane.getPointResult(0);
    expect(result?.point.label).toBe('z₁');
  });

  test('should add multiple points', () => {
    plane.addPoint(1, 0);
    plane.addPoint(0, 1);
    plane.addPoint(-1, 0);

    expect(plane.getPointResult(0)?.point.real).toBe(1);
    expect(plane.getPointResult(1)?.point.imag).toBe(1);
    expect(plane.getPointResult(2)?.point.real).toBe(-1);
  });
});

describe('clearPoints', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should clear all points', () => {
    plane.addPoint(1, 0);
    plane.addPoint(0, 1);
    plane.clearPoints();

    expect(plane.getPointResult(0)).toBeNull();
  });
});

describe('setPoints', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should set points from array', () => {
    const points: ComplexPoint[] = [
      { real: 1, imag: 0, label: 'a' },
      { real: 0, imag: 1, label: 'b' },
    ];

    plane.setPoints(points);

    expect(plane.getPointResult(0)?.point.real).toBe(1);
    expect(plane.getPointResult(1)?.point.imag).toBe(1);
  });
});

describe('getPointResult', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should return null for invalid index', () => {
    expect(plane.getPointResult(0)).toBeNull();
    expect(plane.getPointResult(-1)).toBeNull();
  });

  test('should return complex result with all properties', () => {
    plane.addPoint(3, 4);
    const result = plane.getPointResult(0);

    expect(result).toBeDefined();
    expect(result).toHaveProperty('point');
    expect(result).toHaveProperty('magnitude');
    expect(result).toHaveProperty('phase');
    expect(result).toHaveProperty('polar');
  });

  test('should calculate magnitude correctly', () => {
    plane.addPoint(3, 4);
    const result = plane.getPointResult(0);

    expect(result?.magnitude).toBeCloseTo(5); // sqrt(9 + 16)
  });

  test('should calculate phase correctly', () => {
    plane.addPoint(1, 1);
    const result = plane.getPointResult(0);

    expect(result?.phase).toBeCloseTo(Math.PI / 4, 5); // 45 degrees
  });

  test('should handle negative coordinates', () => {
    plane.addPoint(-1, -1);
    const result = plane.getPointResult(0);

    expect(result?.magnitude).toBeCloseTo(Math.sqrt(2));
    expect(result?.phase).toBeCloseTo(-3 * Math.PI / 4, 5);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    plane.addPoint(1, 1);
    expect(() => plane.render()).not.toThrow();
  });

  test('should render with axes hidden', () => {
    plane.setConfig({ showAxes: false });
    plane.addPoint(1, 1);
    expect(() => plane.render()).not.toThrow();
  });

  test('should render with grid hidden', () => {
    plane.setConfig({ showGrid: false });
    plane.addPoint(1, 1);
    expect(() => plane.render()).not.toThrow();
  });

  test('should render with phase hidden', () => {
    plane.setConfig({ showPhase: false });
    plane.addPoint(1, 1);
    expect(() => plane.render()).not.toThrow();
  });

  test('should render with labels hidden', () => {
    plane.setConfig({ showLabels: false });
    plane.addPoint(1, 1);
    expect(() => plane.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    plane.setConfig({
      pointColor: '#ff0000',
      axisColor: '#00ff00',
      phaseColor: '#0000ff',
      opacity: 0.8,
    });

    const config = plane.getConfig();
    expect(config.pointColor).toBe('#ff0000');
    expect(config.axisColor).toBe('#00ff00');
    expect(config.phaseColor).toBe('#0000ff');
    expect(config.opacity).toBe(0.8);
  });

  test('should partial update configuration', () => {
    plane.setConfig({ fontSize: 18 });
    expect(plane.getConfig().fontSize).toBe(18);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = plane.getConfig();

    expect(config).toHaveProperty('showAxes');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('showLabels');
    expect(config).toHaveProperty('pointColor');
  });
});

describe('ComplexConfig interface', () => {
  test('should support all configuration options', () => {
    const config: ComplexConfig = {
      showAxes: true,
      showGrid: true,
      showLabels: true,
      showPhase: true,
      pointColor: '#e74c3c',
      axisColor: '#333',
      gridColor: '#eee',
      phaseColor: '#9b59b6',
      opacity: 0.7,
      fontSize: 16,
    };

    expect(config.showAxes).toBe(true);
    expect(config.pointColor).toBe('#e74c3c');
  });
});

describe('ComplexPoint interface', () => {
  test('should contain real and imaginary parts', () => {
    const point: ComplexPoint = {
      real: 3,
      imag: 4,
      label: 'z',
    };

    expect(point.real).toBe(3);
    expect(point.imag).toBe(4);
    expect(point.label).toBe('z');
  });
});

describe('ComplexResult interface', () => {
  test('should contain all result properties', () => {
    const result: ComplexResult = {
      point: { real: 1, imag: 1, label: 'w' },
      magnitude: Math.sqrt(2),
      phase: Math.PI / 4,
      polar: { r: Math.sqrt(2), theta: Math.PI / 4 },
    };

    expect(result.point.real).toBe(1);
    expect(result.magnitude).toBeCloseTo(Math.sqrt(2));
    expect(result.phase).toBeCloseTo(Math.PI / 4);
  });
});

describe('complex number operations', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle unit circle points', () => {
    plane.addPoint(1, 0, '1');
    plane.addPoint(0, 1, 'i');
    plane.addPoint(-1, 0, '-1');
    plane.addPoint(0, -1, '-i');

    expect(plane.getPointResult(0)?.magnitude).toBe(1);
    expect(plane.getPointResult(1)?.magnitude).toBe(1);
    expect(plane.getPointResult(2)?.magnitude).toBe(1);
    expect(plane.getPointResult(3)?.magnitude).toBe(1);
  });

  test('should handle origin', () => {
    plane.addPoint(0, 0);
    const result = plane.getPointResult(0);

    expect(result?.magnitude).toBe(0);
  });

  test('should handle real axis points', () => {
    plane.addPoint(5, 0);
    const result = plane.getPointResult(0);

    expect(result?.magnitude).toBe(5);
    expect(result?.phase).toBe(0);
  });

  test('should handle imaginary axis points', () => {
    plane.addPoint(0, 3);
    const result = plane.getPointResult(0);

    expect(result?.magnitude).toBe(3);
    expect(result?.phase).toBeCloseTo(Math.PI / 2, 5);
  });
});

describe('phase calculation', () => {
  let canvas: MockCanvas;
  let plane: ComplexPlane;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    plane = new ComplexPlane(canvas as unknown as HTMLCanvasElement);
  });

  test('should calculate phase for first quadrant', () => {
    plane.addPoint(1, 1);
    const result = plane.getPointResult(0);
    expect(result?.phase).toBeCloseTo(Math.PI / 4, 5);
  });

  test('should calculate phase for second quadrant', () => {
    plane.addPoint(-1, 1);
    const result = plane.getPointResult(0);
    expect(result?.phase).toBeCloseTo(3 * Math.PI / 4, 5);
  });

  test('should calculate phase for third quadrant', () => {
    plane.addPoint(-1, -1);
    const result = plane.getPointResult(0);
    expect(result?.phase).toBeCloseTo(-3 * Math.PI / 4, 5);
  });

  test('should calculate phase for fourth quadrant', () => {
    plane.addPoint(1, -1);
    const result = plane.getPointResult(0);
    expect(result?.phase).toBeCloseTo(-Math.PI / 4, 5);
  });
});
