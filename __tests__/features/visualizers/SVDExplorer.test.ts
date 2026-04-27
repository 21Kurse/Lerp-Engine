/**
 * Tests for SVDExplorer - 3-Step SVD Animation
 */
import {
  SVDExplorer,
  createSVDExplorer,
  SVDConfig,
  SVDStep,
} from '../../../src/features/visualizers/SVDExplorer';

// Mock requestAnimationFrame for Node environment
if (typeof requestAnimationFrame === 'undefined') {
  global.requestAnimationFrame = (callback: any) => {
    return setTimeout(callback, 0);
  };
  global.cancelAnimationFrame = (id: any) => {
    return clearTimeout(id);
  };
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

describe('SVDExplorer', () => {
  let canvas: MockCanvas;
  explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(explorer).toBeInstanceOf(SVDExplorer);
  });

  test('should create via factory function', () => {
    const factoryExplorer = createSVDExplorer(canvas as unknown as HTMLCanvasElement);
    expect(factoryExplorer).toBeInstanceOf(SVDExplorer);
  });

  test('should initialize with identity matrix', () => {
    explorer.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    const svd = explorer.getSVD();
    expect(svd).toBeDefined();
  });
});

describe('setMatrix', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should compute SVD for scaling matrix', () => {
    explorer.setMatrix({ a: 2, b: 0, c: 0, d: 2 });
    const svd = explorer.getSVD();
    expect(svd).toBeDefined();
  });

  test('should compute SVD for rotation matrix', () => {
    const cos = Math.cos(Math.PI / 4);
    const sin = Math.sin(Math.PI / 4);
    explorer.setMatrix({ a: cos, b: -sin, c: sin, d: cos });
    const svd = explorer.getSVD();
    expect(svd).toBeDefined();
  });

  test('should compute SVD for shear matrix', () => {
    explorer.setMatrix({ a: 1, b: 0.5, c: 0, d: 1 });
    const svd = explorer.getSVD();
    expect(svd).toBeDefined();
  });
});

describe('getState', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current state', () => {
    const state = explorer.getState();
    expect(state).toHaveProperty('currentStep');
    expect(state).toHaveProperty('isPlaying');
    expect(state).toHaveProperty('progress');
  });

  test('should start with original step', () => {
    const state = explorer.getState();
    expect(state.currentStep).toBe('original');
  });

  test('should start not playing', () => {
    const state = explorer.getState();
    expect(state.isPlaying).toBe(false);
  });
});

describe('startAnimation', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should start animation', () => {
    explorer.startAnimation();
    const state = explorer.getState();
    expect(state.isPlaying).toBe(true);
  });

  test('should not start multiple times', () => {
    explorer.startAnimation();
    explorer.startAnimation(); // Should not cause issues
    expect(explorer.getState().isPlaying).toBe(true);
  });
});

describe('stopAnimation', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should stop animation', () => {
    explorer.startAnimation();
    explorer.stopAnimation();
    expect(explorer.getState().isPlaying).toBe(false);
  });
});

describe('nextStep', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should advance to next step', () => {
    explorer.nextStep();
    const state = explorer.getState();
    expect(state.currentStep).toBe('VT');
  });

  test('should cycle through all steps', () => {
    const steps = ['VT', 'Sigma', 'U', 'reconstructed', 'original'];
    for (const step of steps) {
      explorer.nextStep();
      expect(explorer.getState().currentStep).toBe(step);
    }
  });
});

describe('prevStep', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should go to previous step', () => {
    explorer.nextStep(); // Go to VT
    explorer.prevStep();
    expect(explorer.getState().currentStep).toBe('original');
  });

  test('should wrap around from original to reconstructed', () => {
    explorer.prevStep();
    expect(explorer.getState().currentStep).toBe('reconstructed');
  });
});

describe('goToStep', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should go to specific step', () => {
    explorer.goToStep('Sigma');
    expect(explorer.getState().currentStep).toBe('Sigma');
  });

  test('should reset progress when changing steps', () => {
    explorer.goToStep('U');
    expect(explorer.getState().progress).toBe(0);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => explorer.render()).not.toThrow();
  });

  test('should render with axes disabled', () => {
    explorer.setConfig({ showAxes: false });
    expect(() => explorer.render()).not.toThrow();
  });

  test('should render with vectors disabled', () => {
    explorer.setConfig({ showVectors: false });
    expect(() => explorer.render()).not.toThrow();
  });

  test('should render with steps disabled', () => {
    explorer.setConfig({ showSteps: false });
    expect(() => explorer.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    explorer.setConfig({
      stepDuration: 3000,
      autoPlay: true,
      color1: '#ff0000',
    });

    const config = explorer.getConfig();
    expect(config.stepDuration).toBe(3000);
    expect(config.autoPlay).toBe(true);
    expect(config.color1).toBe('#ff0000');
  });

  test('should partial update configuration', () => {
    explorer.setConfig({ opacity: 0.9 });

    const config = explorer.getConfig();
    expect(config.opacity).toBe(0.9);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = explorer.getConfig();

    expect(config).toHaveProperty('showSteps');
    expect(config).toHaveProperty('showOriginal');
    expect(config).toHaveProperty('stepDuration');
    expect(config).toHaveProperty('autoPlay');
  });
});

describe('SVDConfig interface', () => {
  test('should support all configuration options', () => {
    const config: SVDConfig = {
      showSteps: true,
      showOriginal: true,
      showReconstructed: true,
      stepDuration: 2000,
      autoPlay: false,
      showVectors: true,
      showAxes: true,
      color1: '#4a90d9',
      color2: '#d94a4a',
      opacity: 0.8,
    };

    expect(config.showSteps).toBe(true);
    expect(config.stepDuration).toBe(2000);
    expect(config.color1).toBe('#4a90d9');
  });
});

describe('SVDStep type', () => {
  test('should support all step types', () => {
    const steps: SVDStep[] = ['original', 'VT', 'Sigma', 'U', 'reconstructed'];
    expect(steps).toHaveLength(5);
  });
});

describe('matrix transformations', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle identity matrix', () => {
    explorer.setMatrix({ a: 1, b: 0, c: 0, d: 1 });
    expect(() => explorer.render()).not.toThrow();
  });

  test('should handle scaling matrix', () => {
    explorer.setMatrix({ a: 3, b: 0, c: 0, d: 3 });
    explorer.startAnimation();
    explorer.render();
    expect(explorer.getState().isPlaying).toBe(true);
  });

  test('should handle non-uniform scaling', () => {
    explorer.setMatrix({ a: 2, b: 0, c: 0, d: 0.5 });
    const svd = explorer.getSVD();
    expect(svd).toBeDefined();
  });
});

describe('animation flow', () => {
  let canvas: MockCanvas;
  let explorer: SVDExplorer;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    explorer = new SVDExplorer(canvas as unknown as HTMLCanvasElement);
  });

  test('should progress through steps', () => {
    const steps: SVDStep[] = ['original', 'VT', 'Sigma', 'U', 'reconstructed'];

    for (const expected of steps) {
      expect(explorer.getState().currentStep).toBe(expected);
      explorer.nextStep();
    }
  });

  test('should reset progress on step change', () => {
    explorer.goToStep('VT');
    const state = explorer.getState();
    expect(state.progress).toBe(0);
  });
});
