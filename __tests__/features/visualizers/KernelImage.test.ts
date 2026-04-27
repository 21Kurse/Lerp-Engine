/**
 * Tests for KernelImage - Null Space and Range Visualization
 */
import {
  KernelImage,
  createKernelImage,
  KernelConfig,
  KernelResult,
} from '../../../src/features/visualizers/KernelImage';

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
}

describe('KernelImage', () => {
  let canvas: MockCanvas;
  kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(kernelImage).toBeInstanceOf(KernelImage);
  });

  test('should create via factory function', () => {
    const factoryKernel = createKernelImage(canvas as unknown as HTMLCanvasElement);
    expect(factoryKernel).toBeInstanceOf(KernelImage);
  });

  test('should initialize with identity matrix', () => {
    const result = kernelImage.getResult();
    expect(result.determinant).toBe(1);
    expect(result.rank).toBe(2);
  });
});

describe('setMatrix', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should update matrix and recompute', () => {
    kernelImage.setMatrix({ a: 2, b: 0, c: 0, d: 2 });
    const result = kernelImage.getResult();
    expect(result.determinant).toBe(4);
  });
});

describe('computeKernelImage', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should detect full rank matrix', () => {
    kernelImage.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(2);
    expect(result.hasKernel).toBe(false);
  });

  test('should detect singular matrix (rank 1)', () => {
    // Columns are parallel: [1, 1] and [2, 2]
    kernelImage.setMatrix({ a: 1, b: 2, c: 1, d: 2 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(1);
    expect(result.hasKernel).toBe(true);
  });

  test('should detect zero matrix (rank 0)', () => {
    kernelImage.setMatrix({ a: 0, b: 0, c: 0, d: 0 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(0);
    expect(result.hasKernel).toBe(true);
  });

  test('should compute correct determinant', () => {
    kernelImage.setMatrix({ a: 3, b: 1, c: 2, d: 4 });
    const result = kernelImage.getResult();
    expect(result.determinant).toBe(10); // 3*4 - 1*2 = 10
  });

  test('should detect shear matrix as full rank', () => {
    kernelImage.setMatrix({ a: 1, b: 0.5, c: 0, d: 1 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(2);
    expect(result.determinant).toBe(1);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => kernelImage.render()).not.toThrow();
  });

  test('should render with kernel hidden', () => {
    kernelImage.setConfig({ showKernel: false });
    expect(() => kernelImage.render()).not.toThrow();
  });

  test('should render with image hidden', () => {
    kernelImage.setConfig({ showImage: false });
    expect(() => kernelImage.render()).not.toThrow();
  });

  test('should render with grid hidden', () => {
    kernelImage.setConfig({ showGrid: false });
    expect(() => kernelImage.render()).not.toThrow();
  });

  test('should render with vectors hidden', () => {
    kernelImage.setConfig({ showVectors: false });
    expect(() => kernelImage.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    kernelImage.setConfig({
      kernelColor: '#ff0000',
      imageColor: '#00ff00',
      opacity: 0.8,
    });

    const config = kernelImage.getConfig();
    expect(config.kernelColor).toBe('#ff0000');
    expect(config.imageColor).toBe('#00ff00');
    expect(config.opacity).toBe(0.8);
  });

  test('should partial update configuration', () => {
    kernelImage.setConfig({ showLabels: false });
    const config = kernelImage.getConfig();
    expect(config.showLabels).toBe(false);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = kernelImage.getConfig();

    expect(config).toHaveProperty('showKernel');
    expect(config).toHaveProperty('showImage');
    expect(config).toHaveProperty('showGrid');
    expect(config).toHaveProperty('kernelColor');
    expect(config).toHaveProperty('imageColor');
  });
});

describe('KernelResult interface', () => {
  test('should contain all required properties', () => {
    const result: KernelResult = {
      hasKernel: true,
      kernelVector: { x: 1, y: -1 },
      imageVector: { x: 1, y: 1 },
      determinant: 0,
      rank: 1,
    };

    expect(result.hasKernel).toBe(true);
    expect(result.kernelVector).toBeDefined();
    expect(result.imageVector).toBeDefined();
    expect(result.determinant).toBe(0);
    expect(result.rank).toBe(1);
  });
});

describe('KernelConfig interface', () => {
  test('should support all configuration options', () => {
    const config: KernelConfig = {
      showKernel: true,
      showImage: true,
      showGrid: true,
      showVectors: true,
      kernelColor: '#e74c3c',
      imageColor: '#3498db',
      gridColor: '#ccc',
      opacity: 0.7,
      showLabels: true,
    };

    expect(config.showKernel).toBe(true);
    expect(config.kernelColor).toBe('#e74c3c');
  });
});

describe('singular matrix detection', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should detect parallel columns', () => {
    // Column 2 = 2 * Column 1
    kernelImage.setMatrix({ a: 1, b: 2, c: 2, d: 4 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(1);
    expect(result.hasKernel).toBe(true);
  });

  test('should detect proportional rows', () => {
    // Row 2 = 3 * Row 1
    kernelImage.setMatrix({ a: 1, b: 2, c: 3, d: 6 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(1);
  });

  test('should handle projection matrix', () => {
    // Projection onto x-axis
    kernelImage.setMatrix({ a: 1, b: 0, c: 0, d: 0 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(1);
    expect(result.hasKernel).toBe(true);
  });
});

describe('full rank matrices', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should identify rotation as full rank', () => {
    const angle = Math.PI / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    kernelImage.setMatrix({ a: cos, b: -sin, c: sin, d: cos });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(2);
  });

  test('should identify scaling as full rank', () => {
    kernelImage.setMatrix({ a: 5, b: 0, c: 0, d: 3 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(2);
  });

  test('should identify reflection as full rank', () => {
    kernelImage.setMatrix({ a: -1, b: 0, c: 0, d: 1 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(2);
    expect(result.determinant).toBe(-1);
  });
});

describe('kernel vector calculation', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should find kernel for projection matrix', () => {
    // Projects onto x-axis: y component goes to 0
    // Kernel is the y-axis direction
    kernelImage.setMatrix({ a: 1, b: 0, c: 0, d: 0 });
    const result = kernelImage.getResult();
    expect(result.hasKernel).toBe(true);
    expect(result.kernelVector).toBeDefined();
  });

  test('should find kernel when columns are parallel', () => {
    kernelImage.setMatrix({ a: 2, b: 4, c: 3, d: 6 });
    const result = kernelImage.getResult();
    expect(result.rank).toBe(1);
    expect(result.kernelVector).toBeDefined();
  });
});

describe('image vector calculation', () => {
  let canvas: MockCanvas;
  let kernelImage: KernelImage;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    kernelImage = new KernelImage(canvas as unknown as HTMLCanvasElement);
  });

  test('should find image direction for singular matrix', () => {
    kernelImage.setMatrix({ a: 1, b: 2, c: 2, d: 4 });
    const result = kernelImage.getResult();
    expect(result.imageVector).toBeDefined();
  });

  test('should not have image for zero matrix', () => {
    kernelImage.setMatrix({ a: 0, b: 0, c: 0, d: 0 });
    const result = kernelImage.getResult();
    expect(result.imageVector).toBeNull();
  });
});
