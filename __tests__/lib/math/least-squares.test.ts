/**
 * Tests for least squares solver.
 */
import {
  solveLeastSquares,
  computeResiduals,
  computeR2,
  fitLine,
  fitPolynomial,
  LinearFitResult,
} from '../../../src/lib/math/least-squares';

describe('solveLeastSquares', () => {
  test('should solve simple linear system', () => {
    // A = [[1, 1], [1, 2], [1, 3]], b = [2, 4, 6]
    // Should find slope = 2, intercept = 0
    const A = [
      [1, 1],
      [1, 2],
      [1, 3],
    ];
    const b = [2, 4, 6];
    const result = solveLeastSquares(A, b);

    // For perfect line y = 2x: intercept = 0, slope = 2
    expect(result[0]).toBeCloseTo(0, 5); // intercept (column of 1s)
    expect(result[1]).toBeCloseTo(2, 5); // slope (column of x)
  });

  test('should handle overdetermined system', () => {
    // 4 equations, 2 unknowns
    const A = [
      [1, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ];
    const b = [1.5, 2.1, 2.9, 3.2];
    const result = solveLeastSquares(A, b);

    // Should approximate y = mx + b
    // Note: result[0] is coefficient for column of 1s (intercept)
    // result[1] is coefficient for column of x values (slope)
    expect(result[0]).toBeCloseTo(0.95, 0); // intercept
    expect(result[1]).toBeCloseTo(0.59, 0); // slope
  });

  test('should throw on singular matrix', () => {
    const A = [
      [1, 1],
      [2, 2],
    ]; // Column 2 = Column 1
    const b = [1, 2];
    expect(() => solveLeastSquares(A, b)).toThrow('singular');
  });
});

describe('computeResiduals', () => {
  test('should compute residuals correctly', () => {
    const A = [
      [1, 1],
      [1, 2],
      [1, 3],
    ];
    const b = [2, 3, 4];
    const x = [1, 1]; // intercept=1, slope=1

    const residuals = computeResiduals(A, b, x);

    // Predicted: [2, 3, 4], Actual: [2, 3, 4]
    // Residuals should be near zero
    expect(residuals[0]).toBeCloseTo(0, 5);
    expect(residuals[1]).toBeCloseTo(0, 5);
    expect(residuals[2]).toBeCloseTo(0, 5);
  });
});

describe('computeR2', () => {
  test('should return 1 for perfect fit', () => {
    const actual = [2, 4, 6, 8];
    const predicted = [2, 4, 6, 8];
    const r2 = computeR2(actual, predicted);
    expect(r2).toBeCloseTo(1, 10);
  });

  test('should return 0 for mean prediction', () => {
    const actual = [2, 4, 6, 8];
    const mean = 5;
    const predicted = [mean, mean, mean, mean];
    const r2 = computeR2(actual, predicted);
    // R² = 0 when predicting mean
    expect(r2).toBeCloseTo(0, 5);
  });

  test('should handle negative values', () => {
    const actual = [-2, -4, -6, -8];
    const predicted = [-2, -4, -6, -8];
    const r2 = computeR2(actual, predicted);
    expect(r2).toBeCloseTo(1, 10);
  });
});

describe('fitLine', () => {
  test('should fit perfect line y = 2x', () => {
    const points: [number, number][] = [
      [0, 0],
      [1, 2],
      [2, 4],
      [3, 6],
    ];
    const result = fitLine(points);

    expect(result.slope).toBeCloseTo(2);
    expect(result.intercept).toBeCloseTo(0);
    expect(result.r2).toBeCloseTo(1, 10);
  });

  test('should fit line y = 0.5x + 1', () => {
    const points: [number, number][] = [
      [0, 1],
      [2, 2],
      [4, 3],
      [6, 4],
    ];
    const result = fitLine(points);

    expect(result.slope).toBeCloseTo(0.5, 5);
    expect(result.intercept).toBeCloseTo(1, 5);
    expect(result.r2).toBeCloseTo(1, 10);
  });

  test('should handle noisy data', () => {
    // Points approximating y = 2x + 1 with noise
    const points: [number, number][] = [
      [0, 1.1],
      [1, 2.9],
      [2, 5.2],
      [3, 6.8],
    ];
    const result = fitLine(points);

    expect(result.slope).toBeCloseTo(1.94, 0);
    expect(result.intercept).toBeCloseTo(1.05, 0);
    expect(result.r2).toBeGreaterThan(0.9);
  });

  test('should throw on less than 2 points', () => {
    const points: [number, number][] = [[1, 2]];
    expect(() => fitLine(points)).toThrow('Need at least 2 points');
  });
});

describe('fitPolynomial', () => {
  test('should fit quadratic polynomial', () => {
    // y = x²
    const points: [number, number][] = [
      [-1, 1],
      [0, 0],
      [1, 1],
      [2, 4],
    ];
    const coeffs = fitPolynomial(points, 2);

    // coeffs = [c0, c1, c2] for c0 + c1*x + c2*x²
    // For y = x²: c0 = 0, c1 = 0, c2 = 1
    expect(coeffs[0]).toBeCloseTo(0, 5); // constant
    expect(coeffs[1]).toBeCloseTo(0, 5); // x coefficient
    expect(coeffs[2]).toBeCloseTo(1, 5); // x² coefficient
  });

  test('should fit linear (degree 1) polynomial', () => {
    const points: [number, number][] = [
      [0, 1],
      [1, 3],
      [2, 5],
    ];
    const coeffs = fitPolynomial(points, 1);

    // y = 1 + 2x
    expect(coeffs[0]).toBeCloseTo(1, 5);
    expect(coeffs[1]).toBeCloseTo(2, 5);
  });
});

describe('LinearFitResult interface', () => {
  test('should return complete fit result', () => {
    const points: [number, number][] = [
      [0, 1],
      [1, 3],
      [2, 5],
    ];
    const result: LinearFitResult = fitLine(points);

    expect(result).toHaveProperty('slope');
    expect(result).toHaveProperty('intercept');
    expect(result).toHaveProperty('r2');
    expect(result).toHaveProperty('residuals');
    expect(Array.isArray(result.residuals)).toBe(true);
  });
});
