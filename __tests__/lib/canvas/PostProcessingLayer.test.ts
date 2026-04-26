/**
 * Tests for PostProcessingLayer - Visual Effects
 *
 * Note: Full visual testing requires browser environment.
 * These tests verify configuration and method availability.
 */
import {
  PostProcessingLayer,
  createPostProcessingLayer,
  PostProcessingOptions,
} from '../../../src/canvas/effects/PostProcessingLayer';

// Mock canvas for Node environment with all required methods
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
  globalAlpha: number = 1;
  filter: string = '';
  lineWidth: number = 1;

  beginPath() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  fill() {}
  clearRect() {}
  fillRect() {}
  arc() {}
  closePath() {}
  drawImage() {}
  createRadialGradient() {
    return {
      addColorStop: () => {},
    };
  }
  getImageData() {
    return {
      data: new Uint8ClampedArray(800 * 600 * 4),
    };
  }
  putImageData() {}
  save() {}
  restore() {}
  createLinearGradient() {
    return {
      addColorStop: () => {},
    };
  }
}

// Mock document for Node environment
const mockCanvas = {
  getContext: () => ({
    clearRect: () => {},
    drawImage: () => {},
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    putImageData: () => {},
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    save: () => {},
    restore: () => {},
  }),
};

(global as any).document = {
  createElement: (tag: string) => {
    if (tag === 'canvas') {
      return mockCanvas;
    }
    return {};
  },
};

describe('PostProcessingLayer', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(layer).toBeInstanceOf(PostProcessingLayer);
  });

  test('should create via factory function', () => {
    const factoryLayer = createPostProcessingLayer(canvas as unknown as HTMLCanvasElement);
    expect(factoryLayer).toBeInstanceOf(PostProcessingLayer);
  });

  test('should initialize with default options', () => {
    const options = layer.getOptions();
    expect(options.bloomEnabled).toBe(false);
    expect(options.chromaticAberrationEnabled).toBe(false);
    expect(options.vignetteEnabled).toBe(false);
  });
});

describe('setBloomEnabled', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should enable bloom', () => {
    layer.setBloomEnabled(true);
    expect(layer.getOptions().bloomEnabled).toBe(true);
  });

  test('should disable bloom', () => {
    layer.setBloomEnabled(true);
    layer.setBloomEnabled(false);
    expect(layer.getOptions().bloomEnabled).toBe(false);
  });
});

describe('setChromaticAberrationEnabled', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should enable chromatic aberration', () => {
    layer.setChromaticAberrationEnabled(true);
    expect(layer.getOptions().chromaticAberrationEnabled).toBe(true);
  });
});

describe('setVignetteEnabled', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should enable vignette', () => {
    layer.setVignetteEnabled(true);
    expect(layer.getOptions().vignetteEnabled).toBe(true);
  });
});

describe('setOptions', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should update multiple options', () => {
    layer.setOptions({
      bloomEnabled: true,
      bloomIntensity: 0.8,
      chromaticAberrationEnabled: true,
    });

    const options = layer.getOptions();
    expect(options.bloomEnabled).toBe(true);
    expect(options.bloomIntensity).toBe(0.8);
    expect(options.chromaticAberrationEnabled).toBe(true);
  });

  test('should update bloom threshold', () => {
    layer.setOptions({ bloomThreshold: 0.5 });
    expect(layer.getOptions().bloomThreshold).toBe(0.5);
  });

  test('should update bloom radius', () => {
    layer.setOptions({ bloomRadius: 15 });
    expect(layer.getOptions().bloomRadius).toBe(15);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => layer.render()).not.toThrow();
  });

  test('should render with bloom enabled', () => {
    layer.setBloomEnabled(true);
    expect(() => layer.render()).not.toThrow();
  });

  test('should render with chromatic aberration enabled', () => {
    layer.setChromaticAberrationEnabled(true);
    expect(() => layer.render()).not.toThrow();
  });

  test('should render with vignette enabled', () => {
    layer.setVignetteEnabled(true);
    expect(() => layer.render()).not.toThrow();
  });

  test('should render with all effects enabled', () => {
    layer.setBloomEnabled(true);
    layer.setChromaticAberrationEnabled(true);
    layer.setVignetteEnabled(true);
    expect(() => layer.render()).not.toThrow();
  });
});

describe('apply', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should apply effects without errors', () => {
    expect(() => layer.apply()).not.toThrow();
  });

  test('should apply with custom source canvas', () => {
    const sourceCanvas = new MockCanvas() as unknown as HTMLCanvasElement;
    expect(() => layer.apply(sourceCanvas)).not.toThrow();
  });
});

describe('clear', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should clear without errors', () => {
    expect(() => layer.clear()).not.toThrow();
  });
});

describe('resize', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should resize canvas', () => {
    layer.resize(1024, 768);
    // Method should complete without error
    expect(layer).toBeDefined();
  });
});

describe('PostProcessingOptions interface', () => {
  test('should support all options', () => {
    const options: PostProcessingOptions = {
      bloomEnabled: true,
      bloomThreshold: 0.5,
      bloomIntensity: 0.8,
      bloomRadius: 15,
      chromaticAberrationEnabled: true,
      chromaticOffset: 3,
      vignetteEnabled: true,
      vignetteIntensity: 0.4,
    };

    expect(options.bloomEnabled).toBe(true);
    expect(options.bloomThreshold).toBe(0.5);
    expect(options.chromaticOffset).toBe(3);
  });
});

describe('effect combinations', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle multiple effects together', () => {
    layer.setOptions({
      bloomEnabled: true,
      bloomIntensity: 0.6,
      chromaticAberrationEnabled: true,
      vignetteEnabled: true,
      vignetteIntensity: 0.5,
    });

    expect(() => layer.render()).not.toThrow();
  });

  test('should toggle effects on and off', () => {
    layer.setBloomEnabled(true);
    layer.render();

    layer.setBloomEnabled(false);
    layer.render();

    expect(layer).toBeDefined();
  });
});

describe('bloom configuration', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should configure bloom with high intensity', () => {
    layer.setOptions({
      bloomEnabled: true,
      bloomIntensity: 1.0,
      bloomRadius: 20,
    });

    const options = layer.getOptions();
    expect(options.bloomIntensity).toBe(1);
    expect(options.bloomRadius).toBe(20);
  });

  test('should configure bloom with low threshold', () => {
    layer.setOptions({
      bloomEnabled: true,
      bloomThreshold: 0.3,
    });

    expect(layer.getOptions().bloomThreshold).toBe(0.3);
  });
});

describe('chromatic aberration configuration', () => {
  let canvas: MockCanvas;
  let layer: PostProcessingLayer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    layer = new PostProcessingLayer(canvas as unknown as HTMLCanvasElement);
  });

  test('should configure chromatic offset', () => {
    layer.setOptions({
      chromaticAberrationEnabled: true,
      chromaticOffset: 5,
    });

    expect(layer.getOptions().chromaticOffset).toBe(5);
  });
});
