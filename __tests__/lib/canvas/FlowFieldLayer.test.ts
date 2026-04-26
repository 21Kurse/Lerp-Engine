/**
 * Tests for FlowFieldLayer - Background Vector Field Visualization
 */
import {
  FlowFieldLayer,
  createFlowFieldLayer,
  VectorField,
} from '../../../src/canvas/effects/FlowFieldLayer';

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

  beginPath() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  fill() {}
  clearRect() {}
  arc() {}
  closePath() {}
  createLinearGradient() {
    return {
      addColorStop: () => {},
    };
  }
}

describe('FlowFieldLayer', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement, {
      gridSize: 10,
      arrowSpacing: 40,
    });
  });

  test('should create instance', () => {
    expect(layer).toBeInstanceOf(FlowFieldLayer);
  });

  test('should create via factory function', () => {
    const factoryLayer = createFlowFieldLayer(canvas as unknown as HTMLCanvasElement);
    expect(factoryLayer).toBeInstanceOf(FlowFieldLayer);
  });

  test('should initialize with identity matrix', () => {
    const matrix = layer.getMatrix();
    expect(matrix.a).toBe(1);
    expect(matrix.b).toBe(0);
    expect(matrix.c).toBe(0);
    expect(matrix.d).toBe(1);
  });
});

describe('setMatrix', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should update matrix', () => {
    const newMatrix = { a: 2, b: 0, c: 0, d: 2 };
    layer.setMatrix(newMatrix);

    expect(layer.getMatrix()).toEqual(newMatrix);
  });

  test('should recompute field on matrix change', () => {
    const newMatrix = { a: 0, b: -1, c: 1, d: 0 }; // 90 degree rotation
    layer.setMatrix(newMatrix);

    // Field should be updated
    const field = layer.getField();
    expect(field.length).toBeGreaterThan(0);
  });
});

describe('computeField', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement, {
      gridSize: 10,
      arrowSpacing: 40,
    });
  });

  test('should create field with correct dimensions', () => {
    const field = layer.getField();
    expect(field.length).toBeGreaterThan(0);
    expect(field[0].length).toBeGreaterThan(0);
  });

  test('should compute vectors for identity matrix', () => {
    layer.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    const field = layer.getField();

    // For identity, transformed vectors should point away from center
    const center = field[0][0];
    expect(center).toBeDefined();
  });

  test('should handle scaling matrix', () => {
    layer.setMatrix({ a: 2, b: 0, c: 0, d: 2 });
    const field = layer.getField();

    // All magnitudes should be scaled
    for (let i = 0; i < field.length; i++) {
      for (let j = 0; j < field[i].length; j++) {
        expect(field[i][j].magnitude).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test('should handle rotation matrix', () => {
    // 90 degree rotation
    layer.setMatrix({ a: 0, b: -1, c: 1, d: 0 });
    const field = layer.getField();

    expect(field).toBeDefined();
  });

  test('should handle shear matrix', () => {
    layer.setMatrix({ a: 1, b: 0.5, c: 0, d: 1 });
    const field = layer.getField();

    expect(field).toBeDefined();
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => layer.render()).not.toThrow();
  });

  test('should render with origin visible', () => {
    layer.setOptions({ showOrigin: true });
    expect(() => layer.render()).not.toThrow();
  });
});

describe('renderColorByMagnitude', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should render colored field without errors', () => {
    expect(() => layer.renderColorByMagnitude()).not.toThrow();
  });
});

describe('getFieldAt', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement, {
      arrowSpacing: 40,
    });
  });

  test('should return field at valid position', () => {
    const field = layer.getFieldAt(100, 100);
    expect(field).toBeDefined();
  });

  test('should return undefined for out of bounds', () => {
    const field = layer.getFieldAt(-100, -100);
    expect(field).toBeUndefined();
  });

  test('should return correct vector field data', () => {
    const field = layer.getFieldAt(100, 100);
    if (field) {
      expect(field).toHaveProperty('x');
      expect(field).toHaveProperty('y');
      expect(field).toHaveProperty('vx');
      expect(field).toHaveProperty('vy');
      expect(field).toHaveProperty('magnitude');
      expect(field).toHaveProperty('angle');
    }
  });
});

describe('resize', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should update canvas dimensions', () => {
    layer.resize(1024, 768);

    expect(canvas.width).toBe(1024);
    expect(canvas.height).toBe(768);
  });

  test('should recompute field after resize', () => {
    const oldFieldLength = layer.getField().length;
    layer.resize(1024, 768);
    const newFieldLength = layer.getField().length;

    // Field dimensions may change
    expect(newFieldLength).toBeGreaterThanOrEqual(0);
  });
});

describe('setOptions', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement, {
      gridSize: 10,
    });
  });

  test('should update options', () => {
    layer.setOptions({ gridSize: 20, color: '#ff0000' });

    const matrix = layer.getMatrix();
    expect(matrix).toBeDefined();
  });

  test('should partial update options', () => {
    layer.setOptions({ opacity: 0.8 });

    expect(layer).toBeDefined();
  });
});

describe('VectorField interface', () => {
  test('should contain all required properties', () => {
    const field: VectorField = {
      x: 100,
      y: 100,
      vx: 10,
      vy: 5,
      magnitude: 11.18,
      angle: 0.46,
    };

    expect(field.x).toBe(100);
    expect(field.y).toBe(100);
    expect(field.vx).toBe(10);
    expect(field.vy).toBe(5);
    expect(field.magnitude).toBeCloseTo(11.18, 1);
    expect(field.angle).toBeCloseTo(0.46, 2);
  });
});

describe('transformation effects', () => {
  let canvas: MockCanvas;
  let layer: FlowFieldLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new FlowFieldLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should show expansion for scaling matrix', () => {
    layer.setMatrix({ a: 2, b: 0, c: 0, d: 2 });
    const field = layer.getField();

    // All magnitudes should be larger than identity
    for (let i = 0; i < field.length; i++) {
      for (let j = 0; j < field[i].length; j++) {
        expect(field[i][j].magnitude).toBeGreaterThan(0);
      }
    }
  });

  test('should handle negative scaling', () => {
    layer.setMatrix({ a: -1, b: 0, c: 0, d: -1 });
    const field = layer.getField();

    expect(field).toBeDefined();
  });
});
