/**
 * Tests for SnapToMath - Magnetic Snapping
 * @jest-environment jsdom
 */
import {
  SnapToMath,
  createSnapToMath,
  SnapResult,
  SnapTarget,
} from '../../../src/features/interactions/SnapToMath';

describe('SnapToMath', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container);
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should create instance', () => {
    expect(snapToMath).toBeInstanceOf(SnapToMath);
  });

  test('should create via factory function', () => {
    const factorySnap = createSnapToMath(container);
    expect(factorySnap).toBeInstanceOf(SnapToMath);
  });

  test('should handle null container', () => {
    expect(() => new SnapToMath(null)).not.toThrow();
  });
});

describe('snapping configuration', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container);
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should return default configuration', () => {
    const config = snapToMath.getConfig();

    expect(config.enabled).toBe(true);
    expect(config.snapToAxes).toBe(true);
    expect(config.snapToOrigin).toBe(true);
    expect(config.snapToGrid).toBe(true);
    expect(config.snapToVectors).toBe(true);
    expect(config.snapThreshold).toBe(15);
    expect(config.gridSnapInterval).toBe(1);
    expect(config.showVisualFeedback).toBe(true);
  });

  test('should update configuration', () => {
    snapToMath.setConfig({
      enabled: false,
      snapThreshold: 20,
      gridSnapInterval: 0.5,
    });

    const config = snapToMath.getConfig();
    expect(config.enabled).toBe(false);
    expect(config.snapThreshold).toBe(20);
    expect(config.gridSnapInterval).toBe(0.5);
  });

  test('should partial update configuration', () => {
    snapToMath.setConfig({ snapThreshold: 25 });
    expect(snapToMath.getConfig().snapThreshold).toBe(25);
  });

  test('should toggle enabled state', () => {
    expect(snapToMath.isEnabled()).toBe(true);
    snapToMath.toggleEnabled();
    expect(snapToMath.isEnabled()).toBe(false);
    snapToMath.toggleEnabled();
    expect(snapToMath.isEnabled()).toBe(true);
  });

  test('should set enabled state', () => {
    snapToMath.setEnabled(false);
    expect(snapToMath.isEnabled()).toBe(false);

    snapToMath.setEnabled(true);
    expect(snapToMath.isEnabled()).toBe(true);
  });
});

describe('snap to origin', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: true,
      snapToAxes: false,
      snapToGrid: false,
      snapToVectors: false,
    });
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should snap to origin when close', () => {
    const result = snapToMath.snap(5, 5);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('origin');
    expect(result.snappedX).toBe(0);
    expect(result.snappedY).toBe(0);
  });

  test('should not snap when far from origin', () => {
    const result = snapToMath.snap(100, 100);

    expect(result.snapped).toBe(false);
    expect(result.target).toBeNull();
  });

  test('should snap to origin explicitly', () => {
    const result = snapToMath.snapToOrigin(50, 50);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('origin');
    expect(result.snappedX).toBe(0);
    expect(result.snappedY).toBe(0);
  });
});

describe('snap to axes', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: false,
      snapToAxes: true,
      snapToGrid: false,
      snapToVectors: false,
    });
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should snap to X-axis when close', () => {
    const result = snapToMath.snap(50, 5);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('axis-x');
    expect(result.snappedY).toBe(0);
  });

  test('should snap to Y-axis when close', () => {
    const result = snapToMath.snap(5, 50);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('axis-y');
    expect(result.snappedX).toBe(0);
  });

  test('should not snap to axes when far', () => {
    const result = snapToMath.snap(50, 50);

    expect(result.snapped).toBe(false);
  });
});

describe('snap to grid', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: false,
      snapToAxes: false,
      snapToGrid: true,
      snapToVectors: false,
      gridSnapInterval: 10,
      snapThreshold: 5,
    });
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should snap to grid lines', () => {
    const result = snapToMath.snap(22, 47);

    // Should snap to nearest grid lines (20, 50)
    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('grid');
  });

  test('should snap to grid with custom interval', () => {
    snapToMath.setConfig({ gridSnapInterval: 0.5 });
    const result = snapToMath.snapToGrid(1.23, 4.56);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('grid');
  });

  test('should snap grid independently', () => {
    const result = snapToMath.snapToGrid(23, 47);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('grid');
  });
});

describe('snap to vectors', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;
  const testVectors = [
    { id: 'v1', x: 10, y: 10 },
    { id: 'v2', x: 50, y: 50 },
    { id: 'v3', x: 100, y: 100 },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: false,
      snapToAxes: false,
      snapToGrid: false,
      snapToVectors: true,
      snapThreshold: 15,
    });
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should snap to nearby vector', () => {
    const result = snapToMath.snap(12, 12, testVectors);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('vector');
    expect(result.snappedX).toBe(10);
    expect(result.snappedY).toBe(10);
  });

  test('should snap to closest vector', () => {
    const result = snapToMath.snap(48, 52, testVectors);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('vector');
    expect(result.snappedX).toBe(50);
    expect(result.snappedY).toBe(50);
  });

  test('should not snap when no vectors nearby', () => {
    const result = snapToMath.snap(200, 200, testVectors);

    expect(result.snapped).toBe(false);
  });

  test('should not snap when disabled', () => {
    snapToMath.setConfig({ snapToVectors: false });
    const result = snapToMath.snap(12, 12, testVectors);

    expect(result.snapped).toBe(false);
  });
});

describe('snap to matrices', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;
  const testMatrices = [
    { id: 'm1', x: 20, y: 20 },
    { id: 'm2', x: 60, y: 60 },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: false,
      snapToAxes: false,
      snapToGrid: false,
      snapToVectors: true,
      snapThreshold: 15,
    });
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should snap to nearby matrix', () => {
    const result = snapToMath.snap(22, 18, undefined, testMatrices);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('matrix');
  });

  test('should snap to closest matrix', () => {
    const result = snapToMath.snap(58, 62, undefined, testMatrices);

    expect(result.snapped).toBe(true);
    expect(result.target?.type).toBe('matrix');
    expect(result.snappedX).toBe(60);
    expect(result.snappedY).toBe(60);
  });
});

describe('findSnapTargets', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;
  const testVectors = [
    { id: 'v1', x: 10, y: 10 },
    { id: 'v2', x: 50, y: 50 },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: true,
      snapToAxes: true,
      snapToGrid: true,
      snapToVectors: true,
      snapThreshold: 15,
      gridSnapInterval: 10,
    });
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should find multiple snap targets', () => {
    const targets = snapToMath.findSnapTargets(8, 8, testVectors);

    expect(targets.length).toBeGreaterThan(0);
    // Should include origin and nearby vector
    expect(targets.some((t) => t.type === 'origin')).toBe(true);
    expect(targets.some((t) => t.type === 'vector')).toBe(true);
  });

  test('should sort targets by distance', () => {
    const targets = snapToMath.findSnapTargets(8, 8, testVectors);

    if (targets.length > 1) {
      for (let i = 1; i < targets.length; i++) {
        expect(targets[i].distance).toBeGreaterThanOrEqual(targets[i - 1].distance);
      }
    }
  });

  test('should return empty array when no targets', () => {
    // Disable grid snapping to get truly empty results
    snapToMath.setConfig({ snapToGrid: false });
    const targets = snapToMath.findSnapTargets(1000, 1000);
    expect(targets).toHaveLength(0);
  });
});

describe('callbacks', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;
  let onSnapCalled: boolean;
  let lastSnapResult: SnapResult | null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    onSnapCalled = false;
    lastSnapResult = null;

    snapToMath = new SnapToMath(
      container,
      { snapToOrigin: true, snapToAxes: false, snapToGrid: false, snapToVectors: false },
      (result) => {
        onSnapCalled = true;
        lastSnapResult = result;
      }
    );
  });

  afterEach(() => {
    snapToMath.destroy();
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  });

  test('should trigger onSnap callback', () => {
    snapToMath.snap(5, 5);

    expect(onSnapCalled).toBe(true);
    expect(lastSnapResult).not.toBeNull();
  });

  test('should pass correct snap result', () => {
    snapToMath.snap(5, 5);

    expect(lastSnapResult?.snapped).toBe(true);
    expect(lastSnapResult?.target?.type).toBe('origin');
  });

  test('should allow setting null callback', () => {
    snapToMath.setOnSnap(null);
    expect(() => snapToMath.snap(5, 5)).not.toThrow();
  });

  test('should update callback with setOnSnap', () => {
    const newCallback = jest.fn();
    snapToMath.setOnSnap(newCallback);

    snapToMath.snap(5, 5);

    expect(newCallback).toHaveBeenCalled();
  });
});

describe('grid parameters', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should set grid parameters', () => {
    expect(() => {
      snapToMath.setGridParams(100, 100, 10);
    }).not.toThrow();
  });
});

describe('destroy', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should cleanup on destroy', () => {
    expect(() => snapToMath.destroy()).not.toThrow();
  });

  test('should disable visual feedback on destroy', () => {
    snapToMath.destroy();
    // Should not throw after destroy
    expect(() => snapToMath.getConfig()).not.toThrow();
  });
});

describe('snap result structure', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, {
      snapToOrigin: true,
      snapToAxes: false,
      snapToGrid: false,
      snapToVectors: false,
    });
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should return correct result structure when snapped', () => {
    const result = snapToMath.snap(5, 5);

    expect(result).toHaveProperty('originalX');
    expect(result).toHaveProperty('originalY');
    expect(result).toHaveProperty('snappedX');
    expect(result).toHaveProperty('snappedY');
    expect(result).toHaveProperty('target');
    expect(result).toHaveProperty('snapped');
    expect(result.snapped).toBe(true);
  });

  test('should return correct result structure when not snapped', () => {
    const result = snapToMath.snap(100, 100);

    expect(result).toHaveProperty('originalX');
    expect(result).toHaveProperty('originalY');
    expect(result).toHaveProperty('snappedX');
    expect(result).toHaveProperty('snappedY');
    expect(result).toHaveProperty('target');
    expect(result).toHaveProperty('snapped');
    expect(result.snapped).toBe(false);
  });

  test('should preserve original coordinates', () => {
    const result = snapToMath.snap(5, 5);

    expect(result.originalX).toBe(5);
    expect(result.originalY).toBe(5);
  });
});

describe('disabled snapping', () => {
  let container: HTMLElement;
  let snapToMath: SnapToMath;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    snapToMath = new SnapToMath(container, { enabled: false });
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should not snap when globally disabled', () => {
    const result = snapToMath.snap(0, 0);

    expect(result.snapped).toBe(false);
    expect(result.target).toBeNull();
  });

  test('should return original coordinates when disabled', () => {
    const result = snapToMath.snap(5, 5);

    expect(result.snappedX).toBe(5);
    expect(result.snappedY).toBe(5);
  });
});
