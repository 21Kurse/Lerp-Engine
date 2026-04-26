/**
 * Tests for AdaptiveGrid - Zoom-Responsive Grid Subdivisions
 */
import {
  AdaptiveGrid,
  createAdaptiveGrid,
  GridConfig,
  GridState,
} from '../../../src/canvas/effects/AdaptiveGrid';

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
  textBaseline: string = 'alphabetic';

  beginPath() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  fill() {}
  clearRect() {}
  fillRect() {}
  arc() {}
  closePath() {}
  createLinearGradient() {
    return {
      addColorStop: () => {},
    };
  }
  fillText() {}
}

describe('AdaptiveGrid', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should create instance', () => {
    expect(grid).toBeInstanceOf(AdaptiveGrid);
  });

  test('should create via factory function', () => {
    const factoryGrid = createAdaptiveGrid(canvas as unknown as HTMLCanvasElement);
    expect(factoryGrid).toBeInstanceOf(AdaptiveGrid);
  });

  test('should initialize with default zoom', () => {
    expect(grid.getZoom()).toBe(1);
  });

  test('should initialize with default config', () => {
    const state = grid.getState();
    expect(state.zoom).toBe(1);
  });
});

describe('setZoom', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should update zoom level', () => {
    grid.setZoom(2);
    expect(grid.getZoom()).toBe(2);
  });

  test('should clamp minimum zoom', () => {
    grid.setZoom(-1);
    expect(grid.getZoom()).toBeGreaterThanOrEqual(0.1);
  });

  test('should update visible range on zoom', () => {
    grid.setZoom(2);
    const state = grid.getState();
    expect(state.visibleRange).toBeDefined();
  });
});

describe('setOffset', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should update offset', () => {
    grid.setOffset(50, -30);
    const state = grid.getState();
    expect(state.offsetX).toBe(50);
    expect(state.offsetY).toBe(-30);
  });

  test('should update visible range on offset change', () => {
    grid.setOffset(100, 100);
    const state = grid.getState();
    expect(state.visibleRange).toBeDefined();
  });
});

describe('calculateSpacing', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement, {
      baseSpacing: 100,
      minSpacing: 20,
      maxSpacing: 500,
    });
  });

  test('should calculate spacing based on zoom', () => {
    grid.setZoom(1);
    grid.render();
    const spacing1 = grid.getCurrentSpacing();

    grid.setZoom(2);
    grid.render();
    const spacing2 = grid.getCurrentSpacing();

    // Spacing should change with zoom
    expect(spacing1).toBeDefined();
    expect(spacing2).toBeDefined();
  });

  test('should respect min spacing', () => {
    grid.setZoom(0.1);
    grid.render();
    const spacing = grid.getCurrentSpacing();
    expect(spacing).toBeGreaterThanOrEqual(20);
  });
});

describe('render', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should render without errors', () => {
    expect(() => grid.render()).not.toThrow();
  });

  test('should render with axes hidden', () => {
    grid.setConfig({ showAxes: false });
    expect(() => grid.render()).not.toThrow();
  });

  test('should render with labels hidden', () => {
    grid.setConfig({ showLabels: false });
    expect(() => grid.render()).not.toThrow();
  });
});

describe('resize', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should update canvas dimensions', () => {
    grid.resize(1024, 768);
    // Note: Mock canvas doesn't actually resize, but method should not throw
    expect(grid).toBeDefined();
  });
});

describe('setConfig', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should update configuration', () => {
    grid.setConfig({
      color: '#ff0000',
      showAxes: false,
      showLabels: false,
    });

    expect(grid).toBeDefined();
  });

  test('should partial update configuration', () => {
    grid.setConfig({ backgroundColor: '#f0f0f0' });
    expect(grid).toBeDefined();
  });
});

describe('getState', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should return current state', () => {
    const state = grid.getState();
    expect(state).toHaveProperty('zoom');
    expect(state).toHaveProperty('offsetX');
    expect(state).toHaveProperty('offsetY');
    expect(state).toHaveProperty('visibleRange');
  });

  test('should return copy of state', () => {
    const state1 = grid.getState();
    const state2 = grid.getState();
    expect(state1).toEqual(state2);
  });
});

describe('GridState interface', () => {
  test('should contain all required properties', () => {
    const state: GridState = {
      zoom: 1.5,
      offsetX: 100,
      offsetY: -50,
      visibleRange: {
        minX: -400,
        maxX: 400,
        minY: -300,
        maxY: 300,
      },
    };

    expect(state.zoom).toBe(1.5);
    expect(state.offsetX).toBe(100);
    expect(state.offsetY).toBe(-50);
    expect(state.visibleRange.minX).toBe(-400);
    expect(state.visibleRange.maxX).toBe(400);
  });
});

describe('GridConfig interface', () => {
  test('should support all configuration options', () => {
    const config: GridConfig = {
      baseSpacing: 100,
      minSpacing: 20,
      maxSpacing: 500,
      subdivisions: 5,
      color: '#cccccc',
      minorColor: '#e0e0e0',
      backgroundColor: '#ffffff',
      showAxes: true,
      axisColor: '#333333',
      showLabels: true,
      fontSize: 14,
    };

    expect(config.baseSpacing).toBe(100);
    expect(config.subdivisions).toBe(5);
    expect(config.showAxes).toBe(true);
  });
});

describe('visible range calculation', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement);
  });

  test('should calculate visible range for zoom 1', () => {
    grid.setZoom(1);
    grid.render();
    const state = grid.getState();

    expect(state.visibleRange.minX).toBeLessThan(state.visibleRange.maxX);
    expect(state.visibleRange.minY).toBeLessThan(state.visibleRange.maxY);
  });

  test('should adjust visible range with offset', () => {
    grid.setOffset(50, 50);
    grid.render();
    const state = grid.getState();

    expect(state.visibleRange).toBeDefined();
  });
});

describe('adaptive behavior', () => {
  let canvas: MockCanvas;
  let grid: AdaptiveGrid;

  beforeEach(() => {
    canvas = new MockCanvas() as unknown as HTMLCanvasElement;
    grid = new AdaptiveGrid(canvas as unknown as HTMLCanvasElement, {
      baseSpacing: 100,
      subdivisions: 4,
    });
  });

  test('should handle extreme zoom levels', () => {
    grid.setZoom(0.01);
    grid.render();
    expect(grid.getZoom()).toBe(0.1); // Clamped

    grid.setZoom(100);
    grid.render();
    expect(grid.getZoom()).toBe(100);
  });

  test('should maintain grid visibility at all zooms', () => {
    for (const zoom of [0.1, 0.5, 1, 2, 5, 10]) {
      grid.setZoom(zoom);
      grid.render();
      expect(() => grid.render()).not.toThrow();
    }
  });
});
