/**
 * Tests for SVD decomposition.
 */
import { svd2x2, SVDResult2x2 } from '../../../src/lib/math/svd';

type Mat2x2 = { a: number; b: number; c: number; d: number };

describe('svd2x2', () => {
  test('should decompose identity matrix', () => {
    const identity: Mat2x2 = { a: 1, b: 0, c: 0, d: 1 };
    const result = svd2x2(identity);

    // For identity: singular values should be 1, 1
    expect(result.singularValues[0]).toBeCloseTo(1);
    expect(result.singularValues[1]).toBeCloseTo(1);
  });

  test('should decompose diagonal matrix', () => {
    // M = [2, 0; 0, 3]
    const diag: Mat2x2 = { a: 2, b: 0, c: 0, d: 3 };
    const result = svd2x2(diag);

    // Singular values should be 3 and 2 (sorted descending)
    expect(result.singularValues[0]).toBeCloseTo(3);
    expect(result.singularValues[1]).toBeCloseTo(2);
  });

  test('should satisfy M ≈ U * Σ * Vt', () => {
    const M: Mat2x2 = { a: 1, b: 2, c: 3, d: 4 };
    const result = svd2x2(M);

    // Reconstruct M from decomposition
    const reconstructed = multiplyMatrices(
      multiplyMatrices(result.U, sigmaToMatrix(result.singularValues)),
      result.Vt
    );

    expect(reconstructed.a).toBeCloseTo(M.a, 5);
    expect(reconstructed.b).toBeCloseTo(M.b, 5);
    expect(reconstructed.c).toBeCloseTo(M.c, 5);
    expect(reconstructed.d).toBeCloseTo(M.d, 5);
  });

  test('should handle rotation matrix', () => {
    // Rotation by 45 degrees
    const cos45 = Math.cos(Math.PI / 4);
    const sin45 = Math.sin(Math.PI / 4);
    const rotation: Mat2x2 = {
      a: cos45,
      b: -sin45,
      c: sin45,
      d: cos45,
    };

    const result = svd2x2(rotation);

    // Singular values should be 1, 1 (rotation preserves length)
    expect(result.singularValues[0]).toBeCloseTo(1, 5);
    expect(result.singularValues[1]).toBeCloseTo(1, 5);
  });

  test('should handle shear matrix', () => {
    // Horizontal shear: [1, k; 0, 1]
    const k = 0.5;
    const shear: Mat2x2 = { a: 1, b: k, c: 0, d: 1 };
    const result = svd2x2(shear);

    // Singular values should be > 0
    expect(result.singularValues[0]).toBeGreaterThan(0);
    expect(result.singularValues[1]).toBeGreaterThan(0);

    // Reconstruct and verify
    const reconstructed = multiplyMatrices(
      multiplyMatrices(result.U, sigmaToMatrix(result.singularValues)),
      result.Vt
    );

    expect(reconstructed.a).toBeCloseTo(shear.a, 5);
    expect(reconstructed.b).toBeCloseTo(shear.b, 5);
    expect(reconstructed.c).toBeCloseTo(shear.c, 5);
    expect(reconstructed.d).toBeCloseTo(shear.d, 5);
  });

  test('should handle singular matrix (det = 0)', () => {
    // Rank 1 matrix: [1, 2; 2, 4]
    const singular: Mat2x2 = { a: 1, b: 2, c: 2, d: 4 };
    const result = svd2x2(singular);

    // One singular value should be near zero
    expect(result.singularValues[0]).toBeGreaterThan(0);
    expect(result.singularValues[1]).toBeCloseTo(0, 5);
  });
});


// Helper: Convert singular values to diagonal matrix
function sigmaToMatrix(sigma: [number, number]): Mat2x2 {
  return {
    a: sigma[0],
    b: 0,
    c: 0,
    d: sigma[1],
  };
}

// Helper: Multiply two 2x2 matrices
function multiplyMatrices(A: Mat2x2, B: Mat2x2): Mat2x2 {
  return {
    a: A.a * B.a + A.b * B.c,
    b: A.a * B.b + A.b * B.d,
    c: A.c * B.a + A.d * B.c,
    d: A.c * B.b + A.d * B.d,
  };
}
