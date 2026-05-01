/**
 * Tests for InfiniteViewport
 */
import {
  CELL_SIZE,
  createInfiniteViewport,
  toLegacyViewport,
  worldToCanvas,
  canvasToWorld,
  InfiniteViewport,
} from '../../../../src/lib/renderer/grid/InfiniteViewport';

describe('CELL_SIZE', () => {
  test('should be 1000', () => {
    expect(CELL_SIZE).toBe(1000);
  });
});

describe('createInfiniteViewport', () => {
  test('should create viewport with default scale of 1', () => {
    const vp = createInfiniteViewport(800, 600);

    expect(vp.cellX).toBe(0);
    expect(vp.cellY).toBe(0);
    expect(vp.fractX).toBe(0.5);
    expect(vp.fractY).toBe(0.5);
    expect(vp.scale).toBe(1);
    expect(vp.canvasWidth).toBe(800);
    expect(vp.canvasHeight).toBe(600);
  });

  test('should create viewport with custom initial scale', () => {
    const vp = createInfiniteViewport(1920, 1080, 2);

    expect(vp.scale).toBe(2);
    expect(vp.canvasWidth).toBe(1920);
    expect(vp.canvasHeight).toBe(1080);
  });

  test('should center the viewport (fract at 0.5)', () => {
    const vp = createInfiniteViewport(100, 100);
    expect(vp.fractX).toBe(0.5);
    expect(vp.fractY).toBe(0.5);
  });
});

describe('toLegacyViewport', () => {
  test('should convert to legacy format centered at origin', () => {
    const vp: InfiniteViewport = {
      cellX: 0,
      cellY: 0,
      fractX: 0.5,
      fractY: 0.5,
      scale: 1,
      canvasWidth: 800,
      canvasHeight: 600,
    };

    const legacy = toLegacyViewport(vp);

    // World origin is at center, so legacy x,y should be -canvas/2
    expect(legacy.x).toBe(-400);
    expect(legacy.y).toBe(-300);
    expect(legacy.width).toBe(800);
    expect(legacy.height).toBe(600);
    expect(legacy.scale).toBe(1);
  });

  test('should handle non-zero cell coordinates', () => {
    const vp: InfiniteViewport = {
      cellX: 1,
      cellY: 2,
      fractX: 0.5,
      fractY: 0.5,
      scale: 1,
      canvasWidth: 100,
      canvasHeight: 100,
    };

    const legacy = toLegacyViewport(vp);

    // World origin at cell (1, 2) center: (1 + 0.5 - 0.5) * 1000 = 1000
    // legacy.x = 1000 - 100/2/1 = 1000 - 50 = 950
    expect(legacy.x).toBe(950);
    expect(legacy.y).toBe(1950); // (2 + 0.5 - 0.5) * 1000 - 50 = 2000 - 50
  });
});

describe('worldToCanvas', () => {
  test('should transform world origin to canvas center at scale 1', () => {
    const vp = createInfiniteViewport(800, 600, 1);
    const worldPoint = { x: 0, y: 0 };

    const canvasPoint = worldToCanvas(worldPoint, vp);

    // World origin should map to canvas center
    expect(canvasPoint.x).toBe(400); // 800/2
    expect(canvasPoint.y).toBe(300); // 600/2
  });

  test('should transform world point at canvas center', () => {
    const vp = createInfiniteViewport(100, 100, 1);
    // World point at canvas center (50, 50) should map to (50, 50)
    const worldPoint = { x: 0, y: 0 };

    const canvasPoint = worldToCanvas(worldPoint, vp);

    expect(canvasPoint.x).toBe(50);
    expect(canvasPoint.y).toBe(50);
  });

  test('should scale correctly for scale=2', () => {
    const vp = createInfiniteViewport(200, 200, 2);
    const worldPoint = { x: 50, y: 50 };

    const canvasPoint = worldToCanvas(worldPoint, vp);

    // At scale 2, 50 world units = 100 canvas units
    // Plus offset to center
    expect(canvasPoint.x).toBe(200);
    expect(canvasPoint.y).toBe(200);
  });

  test('should handle negative world coordinates', () => {
    const vp = createInfiniteViewport(100, 100, 1);
    const worldPoint = { x: -10, y: -10 };

    const canvasPoint = worldToCanvas(worldPoint, vp);

    // Negative world coords should map to less than center
    expect(canvasPoint.x).toBe(40);
    expect(canvasPoint.y).toBe(40);
  });
});

describe('canvasToWorld', () => {
  test('should transform canvas center to world origin', () => {
    const vp = createInfiniteViewport(800, 600, 1);
    const canvasPoint = { x: 400, y: 300 };

    const worldPoint = canvasToWorld(canvasPoint, vp);

    expect(worldPoint.x).toBe(0);
    expect(worldPoint.y).toBe(0);
  });

  test('should be inverse of worldToCanvas', () => {
    const vp = createInfiniteViewport(800, 600, 2);
    const worldPoint = { x: 100, y: 50 };

    const canvasPoint = worldToCanvas(worldPoint, vp);
    const roundTrip = canvasToWorld(canvasPoint, vp);

    expect(roundTrip.x).toBeCloseTo(worldPoint.x, 10);
    expect(roundTrip.y).toBeCloseTo(worldPoint.y, 10);
  });

  test('should handle canvas corner', () => {
    const vp = createInfiniteViewport(100, 100, 1);
    const canvasPoint = { x: 0, y: 0 };

    const worldPoint = canvasToWorld(canvasPoint, vp);

    // Top-left corner should be at -50, -50 in world space
    expect(worldPoint.x).toBe(-50);
    expect(worldPoint.y).toBe(-50);
  });
});

describe('precision at extremes', () => {
  test('should handle large cell coordinates', () => {
    const vp: InfiniteViewport = {
      cellX: 1000000,
      cellY: 1000000,
      fractX: 0.5,
      fractY: 0.5,
      scale: 1,
      canvasWidth: 800,
      canvasHeight: 600,
    };

    const worldPoint = { x: vp.cellX * CELL_SIZE, y: vp.cellY * CELL_SIZE };
    const canvasPoint = worldToCanvas(worldPoint, vp);

    // Should still map to canvas center
    expect(canvasPoint.x).toBe(400);
    expect(canvasPoint.y).toBe(300);
  });

  test('should handle very small scales', () => {
    const vp = createInfiniteViewport(800, 600, 0.001);
    const worldPoint = { x: 1000000, y: 500000 };

    const canvasPoint = worldToCanvas(worldPoint, vp);

    // Should produce valid coordinates (no overflow/underflow)
    expect(Number.isFinite(canvasPoint.x)).toBe(true);
    expect(Number.isFinite(canvasPoint.y)).toBe(true);
  });

  test('should handle very large scales', () => {
    const vp = createInfiniteViewport(800, 600, 10000);
    const canvasPoint = { x: 400, y: 300 };

    const worldPoint = canvasToWorld(canvasPoint, vp);

    // Should produce valid coordinates
    expect(Number.isFinite(worldPoint.x)).toBe(true);
    expect(Number.isFinite(worldPoint.y)).toBe(true);
  });
});

describe('transforms match legacy behavior', () => {
  test('should be consistent with legacy viewport at origin', () => {
    const vp = createInfiniteViewport(800, 600, 1);
    const legacy = toLegacyViewport(vp);

    // Test a few points
    const worldPoints = [
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      { x: -50, y: -25 },
      { x: 200, y: -100 },
    ];

    for (const worldPoint of worldPoints) {
      const canvas = worldToCanvas(worldPoint, vp);

      // Legacy formula: canvas = (world - legacy.x, legacy.y) * scale
      const legacyCanvasX = (worldPoint.x - legacy.x) * legacy.scale;
      const legacyCanvasY = (worldPoint.y - legacy.y) * legacy.scale;

      expect(canvas.x).toBeCloseTo(legacyCanvasX, 10);
      expect(canvas.y).toBeCloseTo(legacyCanvasY, 10);
    }
  });
});
