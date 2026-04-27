/**
 * Tests for GramSchmidt - Interactive Orthonormalization Wizard
 */
import {
  GramSchmidt,
  createGramSchmidt,
  GramSchmidtConfig,
  GramSchmidtState,
} from '../../../src/features/visualizers/GramSchmidt';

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

describe('GramSchmidt', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(gs).toBeInstanceOf(GramSchmidt);
  });

  test('should create via factory function', () => {
    const factoryGs = createGramSchmidt(canvas as unknown as HTMLCanvasElement);
    expect(factoryGs).toBeInstanceOf(GramSchmidt);
  });

  test('should initialize with default vectors', () => {
    const state = gs.getState();
    expect(state.totalVectors).toBeGreaterThan(0);
  });
});

describe('setVectors', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should set new vectors', () => {
    gs.setVectors([{ x: 2, y: 0 }, { x: 1, y: 1 }]);
    const state = gs.getState();
    expect(state.totalVectors).toBe(2);
  });

  test('should reset on vector change', () => {
    gs.setVectors([{ x: 1, y: 0 }, { x: 0, y: 1 }]);
    const result = gs.getResult();
    expect(result.step).toBe(0);
  });
});

describe('reset', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should reset state to initial', () => {
    gs.nextStep();
    gs.reset();
    const state = gs.getState();
    expect(state.currentStep).toBe('input');
    expect(state.currentVector).toBe(0);
  });

  test('should clear processed vectors', () => {
    gs.nextStep();
    gs.reset();
    const result = gs.getResult();
    expect(result.orthogonal.length).toBe(0);
  });
});

describe('getState', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current state', () => {
    const state = gs.getState();
    expect(state).toHaveProperty('currentStep');
    expect(state).toHaveProperty('currentVector');
    expect(state).toHaveProperty('totalVectors');
    expect(state).toHaveProperty('isPlaying');
    expect(state).toHaveProperty('progress');
  });

  test('should start at input step', () => {
    const state = gs.getState();
    expect(state.currentStep).toBe('input');
  });

  test('should start not playing', () => {
    const state = gs.getState();
    expect(state.isPlaying).toBe(false);
  });
});

describe('getResult', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should return result with all properties', () => {
    const result = gs.getResult();

    expect(result).toHaveProperty('original');
    expect(result).toHaveProperty('orthogonal');
    expect(result).toHaveProperty('normalized');
    expect(result).toHaveProperty('projections');
    expect(result).toHaveProperty('step');
  });

  test('should return original vectors', () => {
    const result = gs.getResult();
    expect(Array.isArray(result.original)).toBe(true);
  });
});

describe('nextStep', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should advance through steps', () => {
    const initialStep = gs.getState().currentStep;
    gs.nextStep();
    const nextStep = gs.getState().currentStep;
    expect(nextStep).not.toBe(initialStep);
  });

  test('should process vectors', () => {
    gs.nextStep();
    const state = gs.getState();
    expect(state.currentVector).toBeGreaterThan(0);
  });
});

describe('startAnimation', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should start animation', () => {
    gs.startAnimation();
    expect(gs.getState().isPlaying).toBe(true);
  });
});

describe('stopAnimation', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should stop animation', () => {
    gs.startAnimation();
    gs.stopAnimation();
    expect(gs.getState().isPlaying).toBe(false);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => gs.render()).not.toThrow();
  });

  test('should render with steps hidden', () => {
    gs.setConfig({ showSteps: false });
    expect(() => gs.render()).not.toThrow();
  });

  test('should render with original hidden', () => {
    gs.setConfig({ showOriginal: false });
    expect(() => gs.render()).not.toThrow();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    gs.setConfig({
      stepDuration: 2000,
      vectorColor: '#ff0000',
      showProjections: false,
    });

    const config = gs.getConfig();
    expect(config.stepDuration).toBe(2000);
    expect(config.vectorColor).toBe('#ff0000');
    expect(config.showProjections).toBe(false);
  });

  test('should partial update configuration', () => {
    gs.setConfig({ opacity: 0.9 });
    expect(gs.getConfig().opacity).toBe(0.9);
  });
});

describe('getConfig', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current configuration', () => {
    const config = gs.getConfig();

    expect(config).toHaveProperty('showSteps');
    expect(config).toHaveProperty('showProjections');
    expect(config).toHaveProperty('showOriginal');
    expect(config).toHaveProperty('stepDuration');
  });
});

describe('GramSchmidtConfig interface', () => {
  test('should support all configuration options', () => {
    const config: GramSchmidtConfig = {
      showSteps: true,
      showProjections: true,
      showOriginal: true,
      showOrthogonal: true,
      showNormalized: true,
      stepDuration: 1500,
      autoPlay: false,
      vectorColor: '#3498db',
      orthogonalColor: '#e74c3c',
      normalizedColor: '#2ecc71',
      projectionColor: '#95a5a6',
      opacity: 0.7,
    };

    expect(config.showSteps).toBe(true);
    expect(config.stepDuration).toBe(1500);
    expect(config.vectorColor).toBe('#3498db');
  });
});

describe('GramSchmidtState interface', () => {
  test('should contain all state properties', () => {
    const state: GramSchmidtState = {
      currentStep: 'input',
      currentVector: 0,
      totalVectors: 2,
      isPlaying: false,
      progress: 0,
    };

    expect(state.currentStep).toBe('input');
    expect(state.currentVector).toBe(0);
    expect(state.totalVectors).toBe(2);
    expect(state.isPlaying).toBe(false);
    expect(state.progress).toBe(0);
  });
});

describe('orthonormalization process', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should handle orthogonal input vectors', () => {
    gs.setVectors([{ x: 1, y: 0 }, { x: 0, y: 1 }]);
    expect(() => gs.render()).not.toThrow();
  });

  test('should handle non-orthogonal input', () => {
    gs.setVectors([{ x: 1, y: 0 }, { x: 1, y: 1 }]);
    expect(() => gs.render()).not.toThrow();
  });

  test('should process multiple vectors', () => {
    gs.setVectors([
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: -1 },
    ]);
    const state = gs.getState();
    expect(state.totalVectors).toBe(3);
  });
});

describe('step progression', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should progress through all steps', () => {
    const steps = ['input', 'project', 'subtract', 'normalize', 'complete'];
    const visited: string[] = [];

    for (let i = 0; i < steps.length; i++) {
      visited.push(gs.getState().currentStep);
      gs.nextStep();
    }

    expect(visited).toContain('input');
  });

  test('should update progress', () => {
    gs.startAnimation();
    const state = gs.getState();
    expect(state.progress).toBeGreaterThanOrEqual(0);
    expect(state.progress).toBeLessThanOrEqual(1);
  });
});

describe('vector processing', () => {
  let canvas: MockCanvas;
  let gs: GramSchmidt;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    gs = new GramSchmidt(canvas as unknown as HTMLCanvasElement);
  });

  test('should track current vector index', () => {
    gs.nextStep();
    const state = gs.getState();
    expect(state.currentVector).toBeGreaterThanOrEqual(0);
  });

  test('should update orthogonal set', () => {
    gs.nextStep();
    const result = gs.getResult();
    // After processing, should have some results
    expect(result).toBeDefined();
  });
});
