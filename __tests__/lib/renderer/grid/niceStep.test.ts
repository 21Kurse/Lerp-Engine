/**
 * Tests for the niceStep function (1-2-5 spacing algorithm)
 */
import { niceStep } from '../../../../src/lib/renderer/grid/niceStep';

describe('niceStep', () => {
  describe('default targetPixelSpacing (100)', () => {
    test('should return 100 when scale is 1', () => {
      expect(niceStep(1)).toBe(100);
    });

    test('should return 10 when scale is 10', () => {
      expect(niceStep(10)).toBe(10);
    });

    test('should return 1000 when scale is 0.1', () => {
      expect(niceStep(0.1)).toBe(1000);
    });
  });

  describe('custom targetPixelSpacing', () => {
    test('should use custom spacing when provided', () => {
      // With targetPixelSpacing=50 and scale=1, rawSpacing=50, should round to 50 (5*10)
      expect(niceStep(1, 50)).toBe(50);
    });

    test('should handle targetPixelSpacing=200', () => {
      // rawSpacing = 200/1 = 200, rounds to 200 (2*100)
      expect(niceStep(1, 200)).toBe(200);
    });
  });

  describe('edge cases', () => {
    test('should return 1 when scale is 0', () => {
      expect(niceStep(0)).toBe(1);
    });

    test('should return 1 when scale is negative', () => {
      expect(niceStep(-5)).toBe(1);
    });

    test('should return 1 when scale is NaN', () => {
      expect(niceStep(NaN)).toBe(1);
    });
  });

  describe('1-2-5 rounding', () => {
    test('should round 0.8 to 1 (normalized < 1.5)', () => {
      // rawSpacing = 80, magnitude = 10, normalized = 8 -> rounds to 10 -> result = 100
      // Actually for scale=1.25, targetPixelSpacing=100: rawSpacing=80, mag=10, norm=8 -> 10
      expect(niceStep(1.25, 100)).toBe(100);
    });

    test('should round to 2 when normalized is between 1.5 and 3.5', () => {
      // For scale=2.5, targetPixelSpacing=100: rawSpacing=40, mag=10, norm=4 -> 5
      // Let's find a case for 2: norm between 1.5 and 3.5
      // rawSpacing=25: mag=10, norm=2.5 -> rounds to 2 -> result=20
      expect(niceStep(4, 100)).toBe(20); // 100/4=25, norm=2.5 -> 2*10=20
    });

    test('should round to 5 when normalized is between 3.5 and 7.5', () => {
      // rawSpacing=50: mag=10, norm=5 -> rounds to 5 -> result=50
      expect(niceStep(2, 100)).toBe(50); // 100/2=50, norm=5 -> 5*10=50
    });

    test('should round to 10 when normalized >= 7.5', () => {
      // rawSpacing=80: mag=10, norm=8 -> rounds to 10 -> result=100
      expect(niceStep(1.25, 100)).toBe(100);
    });
  });

  describe('various scales', () => {
    test('should handle very small scales', () => {
      expect(niceStep(0.001, 100)).toBe(100000); // 100/0.001 = 100000
    });

    test('should handle very large scales', () => {
      expect(niceStep(10000, 100)).toBeCloseTo(0.01);
    });
  });

  describe('known scale-step pairs', () => {
    test('scale=1 should give step=100 (default spacing)', () => {
      expect(niceStep(1)).toBe(100);
    });

    test('scale=2 should give step=50', () => {
      expect(niceStep(2)).toBe(50);
    });

    test('scale=5 should give step=20', () => {
      expect(niceStep(5)).toBe(20);
    });

    test('scale=10 should give step=10', () => {
      expect(niceStep(10)).toBe(10);
    });

    test('scale=20 should give step=5', () => {
      expect(niceStep(20)).toBe(5);
    });

    test('scale=50 should give step=2', () => {
      expect(niceStep(50)).toBe(2);
    });

    test('scale=100 should give step=1', () => {
      expect(niceStep(100)).toBe(1);
    });
  });
});
