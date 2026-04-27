/**
 * Tests for ProjectionSnapper - Orthogonal Projection Visualizer
 */
import {
  ProjectionSnapper,
  createProjectionSnapper,
  ProjectionConfig,
  ProjectionResult,
} from '../../../src/features/visualizers/ProjectionSnapper';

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
  setLineDash() {}
}

describe('ProjectionSnapper', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(proj).toBeInstanceOf(ProjectionSnapper);
  });

  test('should create via factory function', () => {
    const factoryProj = createProjectionSnapper(canvas as unknown as HTMLCanvasElement);
    expect(factoryProj).toBeInstanceOf(ProjectionSnapper);
  });
});

describe('setVectors', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should set new vectors', () => {
    proj.setVectors({ x: 3, y: 2 }, { x: 1, y: 0 });
    const result = proj.getResult();
    expect(result.original.x).toBe(3);
    expect(result.original.y).toBe(2);
  });
});

describe('getResult', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should return result with all properties', () => {
    const result = proj.getResult();

    expect(result).toHaveProperty('original');
    expect(result).toHaveProperty('onto');
    expect(result).toHaveProperty('projection');
    expect(result).toHaveProperty('residual');
    expect(result).toHaveProperty('scalar');
    expect(result).toHaveProperty('isOrthogonal');
  });

  test('should project onto x-axis correctly', () => {
    proj.setVectors({ x: 3, y: 4 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(3);
    expect(result.projection.y).toBe(0);
  });

  test('should project onto y-axis correctly', () => {
    proj.setVectors({ x: 3, y: 4 }, { x: 0, y: 1 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(0);
    expect(result.projection.y).toBe(4);
  });

  test('should compute residual correctly', () => {
    proj.setVectors({ x: 5, y: 3 }, { x: 1, y: 0 });
    const result = proj.getResult();

    // Residual = original - projection
    expect(result.residual.x).toBe(0);
    expect(result.residual.y).toBe(3);
  });

  test('should verify orthogonality', () => {
    proj.setVectors({ x: 3, y: 4 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.isOrthogonal).toBe(true);
  });
});

describe('computeProjection', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should project vector onto unit vector', () => {
    proj.setVectors({ x: 2, y: 2 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(2);
    expect(result.projection.y).toBe(0);
  });

  test('should handle non-unit vector', () => {
    proj.setVectors({ x: 4, y: 0 }, { x: 2, y: 0 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(4);
    expect(result.projection.y).toBe(0);
  });

  test('should handle diagonal projection', () => {
    proj.setVectors({ x: 2, y: 0 }, { x: 1, y: 1 });
    const result = proj.getResult();

    // Projection of (2,0) onto (1,1) = (1,1)
    expect(result.projection.x).toBeCloseTo(1);
    expect(result.projection.y).toBeCloseTo(1);
  });

  test('should handle zero vector', () => {
    proj.setVectors({ x: 1, y: 1 }, { x: 0, y: 0 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(0);
    expect(result.projection.y).toBe(0);
  });
});

describe('scalar calculation', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should compute scalar for unit vector', () => {
    proj.setVectors({ x: 3, y: 0 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.scalar).toBe(3);
  });

  test('should compute scalar for non-unit vector', () => {
    proj.setVectors({ x: 4, y: 0 }, { x: 2, y: 0 });
    const result = proj.getResult();

    // scalar = (v·u)/||u||² = (4*2 + 0*0)/(2² + 0²) = 8/4 = 2
    expect(result.scalar).toBe(2);
  });

  test('should compute negative scalar', () => {
    proj.setVectors({ x: -2, y: 0 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.scalar).toBe(-2);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => proj.render()).not.toThrow();
  });

  test('should render with projection hidden', () => {
    proj.setConfig({ showProjection: false });
    expect(() => proj.render()).not.toThrow();
  });

  test('should render with residual hidden', () => {
    proj.setConfig({ showResidual: false });
    expect(() => proj.render()).not.toThrow();
  });

  test('should render with grid hidden', () => {
    proj.setConfig({ showGrid: false });
    expect(() => proj.render()).not.toThrow();
  });

  test('should render with right angle hidden', () => {
    proj.setConfig({ showRightAngle: false });
    expect(() => proj.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    proj.setConfig({
      vectorColor: '#ff0000',
      projectionColor: '#00ff00',
      residualColor: '#0000ff',
      opacity: 0.8,
    });

    const config = proj.getConfig();
    expect(config.vectorColor).toBe('#ff0000');
    expect(config.projectionColor).toBe('#00ff00');
    expect(config.residualColor).toBe('#0000ff');
    expect(config.opacity).toBe(0.8);
  });

  test('should partial update configuration', () => {
    proj.setConfig({ showLabels: false });
    expect(proj.getConfig().showLabels).toBe(false);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = proj.getConfig();

    expect(config).toHaveProperty('showProjection');
    expect(config).toHaveProperty('showResidual');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('vectorColor');
  });
});

describe('ProjectionConfig interface', () => {
  test('should support all configuration options', () => {
    const config: ProjectionConfig = {
      showProjection: true,
      showResidual: true,
      showRightAngle: true,
      showGrid: true,
      showLabels: true,
      vectorColor: '#3498db',
      projectionColor: '#e74c3c',
      residualColor: '#2ecc71',
      gridColor: '#eee',
      opacity: 0.7,
    };

    expect(config.showProjection).toBe(true);
    expect(config.vectorColor).toBe('#3498db');
  });
});

describe('ProjectionResult interface', () => {
  test('should contain all required properties', () => {
    const result: ProjectionResult = {
      original: { x: 3, y: 4 },
      onto: { x: 1, y: 0 },
      projection: { x: 3, y: 0 },
      residual: { x: 0, y: 4 },
      scalar: 3,
      isOrthogonal: true,
    };

    expect(result.original.x).toBe(3);
    expect(result.projection.x).toBe(3);
    expect(result.residual.y).toBe(4);
    expect(result.scalar).toBe(3);
    expect(result.isOrthogonal).toBe(true);
  });
});

describe('orthogonality verification', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should verify orthogonality for axis projection', () => {
    proj.setVectors({ x: 3, y: 4 }, { x: 1, y: 0 });
    const result = proj.getResult();

    // Residual (0, 4) should be orthogonal to projection (3, 0)
    const dot = result.residual.x * result.projection.x + result.residual.y * result.projection.y;
    expect(Math.abs(dot)).toBeLessThan(1e-6);
  });

  test('should verify orthogonality for diagonal', () => {
    proj.setVectors({ x: 2, y: 0 }, { x: 1, y: 1 });
    const result = proj.getResult();

    // Check orthogonality
    const dot = result.residual.x * result.projection.x + result.residual.y * result.projection.y;
    expect(Math.abs(dot)).toBeLessThan(1e-6);
  });
});

describe('special cases', () => {
  let canvas: MockCanvas;
  let proj: ProjectionSnapper;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    proj = new ProjectionSnapper(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle vector parallel to projection line', () => {
    proj.setVectors({ x: 2, y: 0 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(2);
    expect(result.projection.y).toBe(0);
    expect(result.residual.x).toBe(0);
    expect(result.residual.y).toBe(0);
  });

  test('should handle vector perpendicular to projection line', () => {
    proj.setVectors({ x: 0, y: 3 }, { x: 1, y: 0 });
    const result = proj.getResult();

    expect(result.projection.x).toBe(0);
    expect(result.projection.y).toBe(0);
    expect(result.residual.x).toBe(0);
    expect(result.residual.y).toBe(3);
  });
});
