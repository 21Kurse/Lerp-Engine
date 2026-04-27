/**
 * Tests for DeterminantGeometry - Area/Volume Visualization
 */
import {
  DeterminantGeometry2D,
  createDeterminantGeometry,
  DeterminantConfig,
} from '../../../src/features/visualizers/DeterminantGeometry';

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

describe('DeterminantGeometry2D', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(geometry).toBeInstanceOf(DeterminantGeometry2D);
  });

  test('should create via factory function', () => {
    const factoryGeometry = createDeterminantGeometry(canvas as unknown as HTMLCanvasElement);
    expect(factoryGeometry).toBeInstanceOf(DeterminantGeometry2D);
  });

  test('should initialize with identity matrix', () => {
    geometry.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    expect(geometry.getDeterminant()).toBe(1);
  });
});

describe('determinant calculation', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should calculate determinant for identity matrix', () => {
    geometry.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    expect(geometry.getDeterminant()).toBe(1);
  });

  test('should calculate determinant for scaling matrix', () => {
    // 2x2 scaling matrix
    geometry.setMatrix({ a: 2, b: 0, c: 0, d: 2 });
    expect(geometry.getDeterminant()).toBe(4);
  });

  test('should calculate determinant for shear matrix', () => {
    // Shear matrix
    geometry.setMatrix({ a: 1, b: 1, c: 0, d: 1 });
    expect(geometry.getDeterminant()).toBe(1);
  });

  test('should calculate determinant for rotation matrix', () => {
    // 90 degree rotation
    geometry.setMatrix({ a: 0, b: -1, c: 1, d: 0 });
    expect(geometry.getDeterminant()).toBe(1);
  });

  test('should handle negative determinant', () => {
    // Reflection
    geometry.setMatrix({ a: -1, b: 0, c: 0, d: 1 });
    expect(geometry.getDeterminant()).toBe(-1);
  });

  test('should calculate area as absolute value', () => {
    geometry.setMatrix({ a: -2, b: 0, c: 0, d: 2 });
    expect(geometry.getArea()).toBe(4);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => geometry.render()).not.toThrow();
  });

  test('should render with grid enabled', () => {
    geometry.setConfig({ showGrid: true });
    expect(() => geometry.render()).not.toThrow();
  });

  test('should render with area enabled', () => {
    geometry.setConfig({ showArea: true });
    expect(() => geometry.render()).not.toThrow();
  });

  test('should render with vectors enabled', () => {
    geometry.setConfig({ showVectors: true });
    expect(() => geometry.render()).not.toThrow();
  });

  test('should render with all features disabled', () => {
    geometry.setConfig({
      showGrid: false,
      showArea: false,
      showVectors: false,
    });
    expect(() => geometry.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    geometry.setConfig({
      showArea: false,
      showVectors: false,
      color: '#ff0000',
    });

    const config = geometry.getConfig();
    expect(config.showArea).toBe(false);
    expect(config.showVectors).toBe(false);
    expect(config.color).toBe('#ff0000');
  });

  test('should partial update configuration', () => {
    geometry.setConfig({ opacity: 0.8 });

    const config = geometry.getConfig();
    expect(config.opacity).toBe(0.8);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = geometry.getConfig();

    expect(config).toHaveProperty('showArea');
    expect(config).toHaveProperty('showVectors');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('color');
    expect(config).toHaveProperty('opacity');
  });

  test('should return copy of configuration', () => {
    const config1 = geometry.getConfig();
    const config2 = geometry.getConfig();

    expect(config1).toEqual(config2);
  });
});

describe('DeterminantConfig interface', () => {
  test('should support all configuration options', () => {
    const config: DeterminantConfig = {
      showArea: true,
      showVectors: true,
      showGrid: true,
      color: '#4a90d9',
      vectorColor: '#333',
      gridColor: '#ccc',
      opacity: 0.6,
      showLabels: true,
      fontSize: 16,
    };

    expect(config.showArea).toBe(true);
    expect(config.color).toBe('#4a90d9');
    expect(config.fontSize).toBe(16);
  });
});

describe('geometric interpretations', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should show area scaling for 2x scale', () => {
    geometry.setMatrix({ a: 2, b: 0, c: 0, d: 2 });
    expect(geometry.getArea()).toBe(4);
  });

  test('should show area preserved for rotation', () => {
    // Rotation matrices have det = 1
    const angle = Math.PI / 4; // 45 degrees
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    geometry.setMatrix({ a: cos, b: -sin, c: sin, d: cos });

    expect(geometry.getDeterminant()).toBeCloseTo(1, 5);
  });

  test('should show zero area for singular matrix', () => {
    // Singular matrix (linearly dependent columns)
    geometry.setMatrix({ a: 1, b: 2, c: 2, d: 4 });
    expect(geometry.getDeterminant()).toBe(0);
    expect(geometry.getArea()).toBe(0);
  });
});

describe('matrix transformations', () => {
  let canvas: MockCanvas;
  let geometry: DeterminantGeometry2D;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    geometry = new DeterminantGeometry2D(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle identity transformation', () => {
    geometry.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    expect(geometry.getDeterminant()).toBe(1);
  });

  test('should handle uniform scaling', () => {
    geometry.setMatrix({ a: 3, b: 0, c: 0, d: 3 });
    expect(geometry.getDeterminant()).toBe(9);
  });

  test('should handle non-uniform scaling', () => {
    geometry.setMatrix({ a: 2, b: 0, c: 0, d: 3 });
    expect(geometry.getDeterminant()).toBe(6);
  });

  test('should handle horizontal shear', () => {
    geometry.setMatrix({ a: 1, b: 0.5, c: 0, d: 1 });
    expect(geometry.getDeterminant()).toBe(1);
  });

  test('should handle vertical shear', () => {
    geometry.setMatrix({ a: 1, b: 0, c: 0.5, d: 1 });
    expect(geometry.getDeterminant()).toBe(1);
  });
});
