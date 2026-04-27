/**
 * Tests for LeastSquaresViz - Linear Regression Visualizer
 */
import {
  LeastSquaresViz,
  createLeastSquaresViz,
  LeastSquaresConfig,
  RegressionResult,
} from '../../../src/features/visualizers/LeastSquaresViz';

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
  setLineDash() {}
}

describe('LeastSquaresViz', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(viz).toBeInstanceOf(LeastSquaresViz);
  });

  test('should create via factory function', () => {
    const factoryViz = createLeastSquaresViz(canvas as unknown as HTMLCanvasElement);
    expect(factoryViz).toBeInstanceOf(LeastSquaresViz);
  });
});

describe('addPoint', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should add data point', () => {
    viz.addPoint(3, 4);
    const result = viz.getResult();
    expect(result.points.length).toBe(1);
  });

  test('should add multiple points', () => {
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    viz.addPoint(5, 6);

    const result = viz.getResult();
    expect(result.points.length).toBe(3);
  });
});

describe('addPoints', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should add multiple points at once', () => {
    viz.addPoints([{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }]);

    const result = viz.getResult();
    expect(result.points.length).toBe(3);
  });
});

describe('clearPoints', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should clear all points', () => {
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    viz.clearPoints();

    const result = viz.getResult();
    expect(result.points.length).toBe(0);
  });
});

describe('removePoint', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should remove point at index', () => {
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    viz.addPoint(5, 6);

    viz.removePoint(1);

    const result = viz.getResult();
    expect(result.points.length).toBe(2);
    expect(result.points[0].x).toBe(1);
    expect(result.points[1].x).toBe(5);
  });

  test('should not remove point for invalid index', () => {
    viz.addPoint(1, 2);

    viz.removePoint(-1);
    viz.removePoint(5);

    const result = viz.getResult();
    expect(result.points.length).toBe(1);
  });
});

describe('getResult', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should return result with all properties', () => {
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    const result = viz.getResult();

    expect(result).toHaveProperty('points');
    expect(result).toHaveProperty('fit');
    expect(result).toHaveProperty('slope');
    expect(result).toHaveProperty('intercept');
    expect(result).toHaveProperty('r2');
    expect(result).toHaveProperty('residuals');
    expect(result).toHaveProperty('hasFit');
  });

  test('should return hasFit false with less than 2 points', () => {
    viz.addPoint(1, 2);
    const result = viz.getResult();

    expect(result.hasFit).toBe(false);
  });

  test('should return hasFit true with 2 or more points', () => {
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    const result = viz.getResult();

    expect(result.hasFit).toBe(true);
  });

  test('should calculate slope and intercept for perfect line', () => {
    // Points on line y = 2x + 1
    viz.addPoint(0, 1);
    viz.addPoint(1, 3);
    viz.addPoint(2, 5);
    const result = viz.getResult();

    expect(result.slope).toBeCloseTo(2, 5);
    expect(result.intercept).toBeCloseTo(1, 5);
  });

  test('should calculate R² for perfect fit', () => {
    // Points on line y = 2x + 1
    viz.addPoint(0, 1);
    viz.addPoint(1, 3);
    viz.addPoint(2, 5);
    const result = viz.getResult();

    expect(result.r2).toBeCloseTo(1, 5);
  });
});

describe('linear regression calculation', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle horizontal line', () => {
    viz.addPoint(0, 3);
    viz.addPoint(1, 3);
    viz.addPoint(2, 3);
    const result = viz.getResult();

    expect(result.slope).toBeCloseTo(0, 5);
    expect(result.intercept).toBeCloseTo(3, 5);
  });

  test('should handle vertical relationship', () => {
    viz.addPoint(2, 0);
    viz.addPoint(2, 1);
    viz.addPoint(2, 2);
    const result = viz.getResult();

    // For x = constant, slope approaches infinity
    // This tests the edge case handling
    expect(result.hasFit).toBe(true);
  });

  test('should handle negative slope', () => {
    viz.addPoint(0, 5);
    viz.addPoint(1, 3);
    viz.addPoint(2, 1);
    const result = viz.getResult();

    expect(result.slope).toBeCloseTo(-2, 5);
    expect(result.intercept).toBeCloseTo(5, 5);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    viz.addPoint(1, 2);
    expect(() => viz.render()).not.toThrow();
  });

  test('should render with line hidden', () => {
    viz.setConfig({ showLine: false });
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    expect(() => viz.render()).not.toThrow();
  });

  test('should render with residuals hidden', () => {
    viz.setConfig({ showResiduals: false });
    viz.addPoint(1, 2);
    viz.addPoint(3, 4);
    expect(() => viz.render()).not.toThrow();
  });

  test('should render with equation hidden', () => {
    viz.setConfig({ showEquation: false });
    viz.addPoint(1, 2);
    expect(() => viz.render()).not.toThrow();
  });

  test('should render with R² hidden', () => {
    viz.setConfig({ showR2: false });
    viz.addPoint(1, 2);
    expect(() => viz.render()).not.toThrow();
  });

  test('should render with grid hidden', () => {
    viz.setConfig({ showGrid: false });
    viz.addPoint(1, 2);
    expect(() => viz.render()).not.toThrow();
  });

  test('should render with points hidden', () => {
    viz.setConfig({ showPoints: false });
    viz.addPoint(1, 2);
    expect(() => viz.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    viz.setConfig({
      pointColor: '#ff0000',
      lineColor: '#00ff00',
      residualColor: '#0000ff',
      opacity: 0.8,
    });

    const config = viz.getConfig();
    expect(config.pointColor).toBe('#ff0000');
    expect(config.lineColor).toBe('#00ff00');
    expect(config.residualColor).toBe('#0000ff');
    expect(config.opacity).toBe(0.8);
  });

  test('should partial update configuration', () => {
    viz.setConfig({ showPoints: false });
    expect(viz.getConfig().showPoints).toBe(false);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = viz.getConfig();

    expect(config).toHaveProperty('showPoints');
    expect(config).toHaveProperty('showLine');
    expect(config).toHaveProperty('showResiduals');
    expect(config).toHaveProperty('showEquation');
    expect(config).toHaveProperty('showR2');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('pointColor');
  });
});

describe('LeastSquaresConfig interface', () => {
  test('should support all configuration options', () => {
    const config: LeastSquaresConfig = {
      showPoints: true,
      showLine: true,
      showResiduals: true,
      showEquation: true,
      showR2: true,
      showGrid: true,
      pointColor: '#e74c3c',
      lineColor: '#3498db',
      residualColor: '#2ecc71',
      gridColor: '#eee',
      opacity: 0.7,
      pointSize: 6,
    };

    expect(config.showPoints).toBe(true);
    expect(config.pointColor).toBe('#e74c3c');
  });
});

describe('RegressionResult interface', () => {
  test('should contain all required properties', () => {
    const result: RegressionResult = {
      points: [{ x: 1, y: 2 }, { x: 3, y: 4 }],
      fit: null,
      slope: 1,
      intercept: 1,
      r2: 0.95,
      residuals: [0.1, -0.1],
      hasFit: true,
    };

    expect(result.points.length).toBe(2);
    expect(result.slope).toBe(1);
    expect(result.r2).toBe(0.95);
  });
});

describe('R² calculation', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should calculate R² for noisy data', () => {
    // Add some noisy data points
    viz.addPoint(1, 2.1);
    viz.addPoint(2, 3.9);
    viz.addPoint(3, 6.2);
    viz.addPoint(4, 7.8);

    const result = viz.getResult();

    // R² should be between 0 and 1
    expect(result.r2).toBeGreaterThanOrEqual(0);
    expect(result.r2).toBeLessThanOrEqual(1);
  });
});

describe('residual calculation', () => {
  let canvas: MockCanvas;
  let viz: LeastSquaresViz;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    viz = new LeastSquaresViz(canvas as unknown as HTMLCanvasElement);
  });

  test('should calculate residuals for each point', () => {
    viz.addPoint(0, 1);
    viz.addPoint(1, 3);
    viz.addPoint(2, 5);

    const result = viz.getResult();

    // For perfect line y = 2x + 1, residuals should be near zero
    expect(result.residuals.length).toBe(3);
  });
});
