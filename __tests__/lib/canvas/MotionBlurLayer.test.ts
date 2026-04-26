/**
 * Tests for MotionBlurLayer - Vector Trail Visualization
 *
 * Note: Canvas rendering is tested indirectly via method calls.
 * Full visual testing requires browser environment.
 */
import {
  MotionBlurLayer,
  createMotionBlurLayer,
  TrailPoint,
  VectorTrail,
} from '../../../src/canvas/effects/MotionBlurLayer';

// Mock canvas context for Node environment
class MockCanvasContext {
  strokeStyle: string = '';
  lineWidth: number = 1;
  lineCap: string = 'butt';
  lineJoin: string = 'miter';
  fillStyle: string = '';

  beginPath() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  fill() {}
  clearRect() {}
  createLinearGradient() {
    return {
      addColorStop: () => {},
    };
  }
}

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

describe('MotionBlurLayer', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement, {
      maxLength: 10,
      decayRate: 0.1,
      minAlpha: 0.01,
    });
  });

  test('should create instance', () => {
    expect(layer).toBeInstanceOf(MotionBlurLayer);
  });

  test('should create via factory function', () => {
    const factoryLayer = createMotionBlurLayer(canvas as unknown as HTMLCanvasElement);
    expect(factoryLayer).toBeInstanceOf(MotionBlurLayer);
  });
});

describe('addTrail', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should add trail for new vector', () => {
    layer.addTrail('v1', 100, 100);

    const trail = layer.getTrail('v1');
    expect(trail).toBeDefined();
    expect(trail?.points.length).toBe(1);
    expect(trail?.points[0].x).toBe(100);
    expect(trail?.points[0].y).toBe(100);
    expect(trail?.points[0].age).toBe(1);
  });

  test('should append point to existing trail', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v1', 120, 110);

    const trail = layer.getTrail('v1');
    expect(trail?.points.length).toBe(2);
    expect(trail?.points[1].x).toBe(120);
    expect(trail?.points[1].y).toBe(110);
  });

  test('should calculate velocity for new point', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v1', 120, 110);

    const trail = layer.getTrail('v1');
    expect(trail?.points[1].vx).toBe(20);
    expect(trail?.points[1].vy).toBe(10);
  });

  test('should respect max length', () => {
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement, { maxLength: 5 });

    for (let i = 0; i < 10; i++) {
      layer.addTrail('v1', 100 + i * 10, 100 + i * 10);
    }

    const trail = layer.getTrail('v1');
    expect(trail?.points.length).toBe(5);
  });

  test('should use custom color', () => {
    layer.addTrail('v1', 100, 100, 'rgba(255, 0, 0, 0.5)');

    const trail = layer.getTrail('v1');
    expect(trail?.color).toBe('rgba(255, 0, 0, 0.5)');
  });
});

describe('update', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement, {
      decayRate: 0.1,
      minAlpha: 0.01,
    });
  });

  test('should decrease age of all points', () => {
    layer.addTrail('v1', 100, 100);
    layer.update();

    const trail = layer.getTrail('v1');
    expect(trail?.points[0].age).toBeLessThan(1);
  });

  test('should remove expired points', () => {
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement, {
      decayRate: 0.5,
      minAlpha: 0.1,
    });

    layer.addTrail('v1', 100, 100);

    // Age past minAlpha - trail should be removed when empty
    for (let i = 0; i < 3; i++) {
      layer.update();
    }

    // Trail should be removed when all points expire
    const trail = layer.getTrail('v1');
    expect(trail).toBeUndefined();
  });

  test('should remove empty trails', () => {
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement, {
      decayRate: 1.0,
      minAlpha: 0.1,
    });

    layer.addTrail('v1', 100, 100);
    layer.update(); // Should expire immediately

    expect(layer.getTrail('v1')).toBeUndefined();
  });
});

describe('removeTrail', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should remove trail by id', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v2', 200, 200);

    layer.removeTrail('v1');

    expect(layer.getTrail('v1')).toBeUndefined();
    expect(layer.getTrail('v2')).toBeDefined();
  });
});

describe('clear', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should remove all trails', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v2', 200, 200);
    layer.addTrail('v3', 300, 300);

    layer.clear();

    expect(layer.getAllTrails().length).toBe(0);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v1', 120, 110);

    expect(() => layer.render()).not.toThrow();
  });

  test('should handle empty trails', () => {
    expect(() => layer.render()).not.toThrow();
  });
});

describe('renderGradient', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should render gradient without errors', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v1', 120, 110);

    expect(() => layer.renderGradient()).not.toThrow();
  });
});

describe('setTrailColor', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should update trail color', () => {
    layer.addTrail('v1', 100, 100, 'rgba(0, 0, 255, 0.5)');
    layer.setTrailColor('v1', 'rgba(255, 0, 0, 0.8)');

    const trail = layer.getTrail('v1');
    expect(trail?.color).toBe('rgba(255, 0, 0, 0.8)');
  });

  test('should handle non-existent trail', () => {
    expect(() => layer.setTrailColor('nonexistent', 'red')).not.toThrow();
  });
});

describe('getAllTrails', () => {
  let canvas: MockCanvas;
  let layer: MotionBlurLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new MotionBlurLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should return all trails', () => {
    layer.addTrail('v1', 100, 100);
    layer.addTrail('v2', 200, 200);
    layer.addTrail('v3', 300, 300);

    const trails = layer.getAllTrails();
    expect(trails.length).toBe(3);
    expect(trails.map(t => t.id)).toEqual(expect.arrayContaining(['v1', 'v2', 'v3']));
  });

  test('should return empty array when no trails', () => {
    const trails = layer.getAllTrails();
    expect(trails.length).toBe(0);
  });
});

describe('TrailPoint interface', () => {
  test('should support optional velocity', () => {
    const point: TrailPoint = {
      x: 100,
      y: 100,
      age: 1,
      vx: 10,
      vy: -5,
    };

    expect(point.x).toBe(100);
    expect(point.y).toBe(100);
    expect(point.vx).toBe(10);
    expect(point.vy).toBe(-5);
  });
});

describe('VectorTrail interface', () => {
  test('should contain id, points, and color', () => {
    const trail: VectorTrail = {
      id: 'test-trail',
      points: [
        { x: 0, y: 0, age: 1 },
        { x: 10, y: 10, age: 0.9, vx: 10, vy: 10 },
      ],
      color: 'blue',
    };

    expect(trail.id).toBe('test-trail');
    expect(trail.points.length).toBe(2);
    expect(trail.color).toBe('blue');
  });
});
