/**
 * Tests for TransitionEngine helper functions.
 *
 * Note: Full animation testing requires browser environment.
 * These tests verify the mathematical correctness of interpolation.
 */
import { lerpMatrix, easeInOutCubic } from '../../../src/lib/math/interpolation';

type Mat2x2 = { a: number; b: number; c: number; d: number };

describe('lerpMatrix', () => {
  test('should return from matrix when t=0', () => {
    const from: Mat2x2 = { a: 1, b: 2, c: 3, d: 4 };
    const to: Mat2x2 = { a: 5, b: 6, c: 7, d: 8 };
    const result = lerpMatrix(from, to, 0);

    expect(result).toEqual(from);
  });

  test('should return to matrix when t=1', () => {
    const from: Mat2x2 = { a: 1, b: 2, c: 3, d: 4 };
    const to: Mat2x2 = { a: 5, b: 6, c: 7, d: 8 };
    const result = lerpMatrix(from, to, 1);

    expect(result).toEqual(to);
  });

  test('should interpolate at t=0.5', () => {
    const from: Mat2x2 = { a: 0, b: 0, c: 0, d: 0 };
    const to: Mat2x2 = { a: 10, b: 10, c: 10, d: 10 };
    const result = lerpMatrix(from, to, 0.5);

    expect(result.a).toBe(5);
    expect(result.b).toBe(5);
    expect(result.c).toBe(5);
    expect(result.d).toBe(5);
  });

  test('should interpolate identity to scaled matrix', () => {
    const identity: Mat2x2 = { a: 1, b: 0, c: 0, d: 1 };
    const doubled: Mat2x2 = { a: 2, b: 0, c: 0, d: 2 };
    const result = lerpMatrix(identity, doubled, 0.5);

    expect(result.a).toBeCloseTo(1.5);
    expect(result.b).toBeCloseTo(0);
    expect(result.c).toBeCloseTo(0);
    expect(result.d).toBeCloseTo(1.5);
  });
});

describe('easeInOutCubic', () => {
  test('should return 0 at t=0', () => {
    expect(easeInOutCubic(0)).toBe(0);
  });

  test('should return 1 at t=1', () => {
    expect(easeInOutCubic(1)).toBe(1);
  });

  test('should return 0.5 at t=0.5', () => {
    expect(easeInOutCubic(0.5)).toBe(0.5);
  });

  test('should produce smooth S-curve', () => {
    // First quarter should be less than halfway
    expect(easeInOutCubic(0.25)).toBeLessThan(0.5);
    // Third quarter should be more than halfway
    expect(easeInOutCubic(0.75)).toBeGreaterThan(0.5);
  });
});
