/**
 * Comprehensive tests for interpolation module.
 */

import {
  lerp,
  easeInOutCubic,
  easeOutElastic,
  lerpMatrix,
  lerpVectors,
  lerpVectors3D,
} from '../../../src/lib/math/interpolation';

type Mat2x2 = { a: number; b: number; c: number; d: number };
type Vec2 = { x: number; y: number };
type Vec3 = { x: number; y: number; z: number };

describe('lerp', () => {
  test('returns start when t=0', () => {
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(5, 15, 0)).toBe(5);
  });

  test('returns end when t=1', () => {
    expect(lerp(0, 10, 1)).toBe(10);
    expect(lerp(5, 15, 1)).toBe(15);
  });

  test('returns midpoint when t=0.5', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(4, 8, 0.5)).toBe(6);
  });

  test('handles negative values', () => {
    expect(lerp(-5, 5, 0.5)).toBe(0);
    expect(lerp(-10, -5, 0.5)).toBe(-7.5);
    expect(lerp(-5, 5, 0)).toBe(-5);
    expect(lerp(-5, 5, 1)).toBe(5);
  });

  test('extrapolates when t outside [0, 1]', () => {
    expect(lerp(0, 10, 2)).toBe(20);
    expect(lerp(0, 10, -1)).toBe(-10);
  });
});

describe('easeInOutCubic', () => {
  test('returns 0 at t=0', () => {
    expect(easeInOutCubic(0)).toBe(0);
  });

  test('returns 1 at t=1', () => {
    expect(easeInOutCubic(1)).toBe(1);
  });

  test('returns 0.5 at t=0.5 (symmetry)', () => {
    expect(easeInOutCubic(0.5)).toBe(0.5);
  });

  test('first half uses 4*t^3 formula', () => {
    // At t=0.25: 4 * 0.25^3 = 4 * 0.015625 = 0.0625
    expect(easeInOutCubic(0.25)).toBeCloseTo(0.0625);
  });

  test('second half uses 1 - (-2t + 2)^3 / 2 formula', () => {
    // At t=0.75: 1 - (-1.5 + 2)^3 / 2 = 1 - (0.5)^3 / 2 = 1 - 0.125/2 = 0.9375
    expect(easeInOutCubic(0.75)).toBeCloseTo(0.9375);
  });

  test('is monotonically increasing', () => {
    const values = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map(easeInOutCubic);
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]);
    }
  });
});

describe('easeOutElastic', () => {
  test('returns 0 at t=0', () => {
    expect(easeOutElastic(0)).toBe(0);
  });

  test('returns 1 at t=1', () => {
    expect(easeOutElastic(1)).toBe(1);
  });

  test('produces elastic overshoot between t=0 and t=1', () => {
    // Elastic easing should overshoot above 1 and bounce back
    // Around t=0.3-0.4, it typically peaks above 1
    const peakValue = easeOutElastic(0.15);
    expect(peakValue).toBeGreaterThan(1);
  });

  test('returns to 1 by t=1', () => {
    // Ensure no drift from the expected value
    expect(easeOutElastic(1)).toBe(1);
  });
});

describe('lerpMatrix', () => {
  const identity: Mat2x2 = { a: 1, b: 0, c: 0, d: 1 };
  const scaled: Mat2x2 = { a: 2, b: 0, c: 0, d: 2 };
  const rotated: Mat2x2 = { a: 0, b: -1, c: 1, d: 0 };

  test('returns from matrix when t=0', () => {
    const result = lerpMatrix(identity, scaled, 0);
    expect(result).toEqual(identity);
  });

  test('returns to matrix when t=1', () => {
    const result = lerpMatrix(identity, scaled, 1);
    expect(result).toEqual(scaled);
  });

  test('interpolates all 4 elements independently', () => {
    const result = lerpMatrix(identity, scaled, 0.5);
    expect(result.a).toBeCloseTo(1.5);
    expect(result.b).toBeCloseTo(0);
    expect(result.c).toBeCloseTo(0);
    expect(result.d).toBeCloseTo(1.5);
  });

  test('handles complex matrix interpolation', () => {
    const result = lerpMatrix(identity, rotated, 0.5);
    expect(result.a).toBeCloseTo(0.5);
    expect(result.b).toBeCloseTo(-0.5);
    expect(result.c).toBeCloseTo(0.5);
    expect(result.d).toBeCloseTo(0.5);
  });
});

describe('lerpVectors', () => {
  const origin: Vec2 = { x: 0, y: 0 };
  const unitX: Vec2 = { x: 1, y: 0 };
  const unitY: Vec2 = { x: 0, y: 1 };
  const diagonal: Vec2 = { x: 3, y: 4 };

  test('returns from vector when t=0', () => {
    const result = lerpVectors(origin, unitX, 0);
    expect(result).toEqual(origin);
  });

  test('returns to vector when t=1', () => {
    const result = lerpVectors(origin, unitX, 1);
    expect(result).toEqual(unitX);
  });

  test('interpolates both x and y', () => {
    const result = lerpVectors(origin, diagonal, 0.5);
    expect(result.x).toBeCloseTo(1.5);
    expect(result.y).toBeCloseTo(2);
  });

  test('works with negative coordinates', () => {
    const from: Vec2 = { x: -5, y: -10 };
    const to: Vec2 = { x: 5, y: 10 };
    const result = lerpVectors(from, to, 0.5);
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(0);
  });
});

describe('lerpVectors3D', () => {
  const origin: Vec3 = { x: 0, y: 0, z: 0 };
  const unitX: Vec3 = { x: 1, y: 0, z: 0 };
  const unitY: Vec3 = { x: 0, y: 1, z: 0 };
  const unitZ: Vec3 = { x: 0, y: 0, z: 1 };
  const diagonal: Vec3 = { x: 2, y: 3, z: 6 };

  test('returns from vector when t=0', () => {
    const result = lerpVectors3D(origin, unitX, 0);
    expect(result).toEqual(origin);
  });

  test('returns to vector when t=1', () => {
    const result = lerpVectors3D(origin, unitX, 1);
    expect(result).toEqual(unitX);
  });

  test('interpolates x, y, and z', () => {
    const result = lerpVectors3D(origin, diagonal, 0.5);
    expect(result.x).toBeCloseTo(1);
    expect(result.y).toBeCloseTo(1.5);
    expect(result.z).toBeCloseTo(3);
  });

  test('works with negative coordinates', () => {
    const from: Vec3 = { x: -10, y: -20, z: -30 };
    const to: Vec3 = { x: 10, y: 20, z: 30 };
    const result = lerpVectors3D(from, to, 0.5);
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(0);
    expect(result.z).toBeCloseTo(0);
  });

  test('handles 3D rotation interpolation scenario', () => {
    const from: Vec3 = { x: 1, y: 0, z: 0 };
    const to: Vec3 = { x: 0, y: 1, z: 0 };
    const result = lerpVectors3D(from, to, 0.5);
    expect(result.x).toBeCloseTo(0.5);
    expect(result.y).toBeCloseTo(0.5);
    expect(result.z).toBeCloseTo(0);
  });
});
