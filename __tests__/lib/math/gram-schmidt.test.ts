/**
 * Tests for modified Gram-Schmidt orthonormalization.
 */
import {
  orthonormalize,
  orthonormalize3D,
  project,
  project3D,
  isOrthonormal,
  isOrthonormal3D,
} from '../../../src/lib/math/gram-schmidt';

type Vec2 = { x: number; y: number };
type Vec3 = { x: number; y: number; z: number };

describe('project', () => {
  test('should project (1, 1) onto (1, 0) = (1, 0)', () => {
    const v = { x: 1, y: 1 };
    const u = { x: 1, y: 0 };
    const result = project(v, u);
    expect(result.x).toBeCloseTo(1);
    expect(result.y).toBeCloseTo(0);
  });

  test('should project (2, 3) onto (1, 0) = (2, 0)', () => {
    const v = { x: 2, y: 3 };
    const u = { x: 1, y: 0 };
    const result = project(v, u);
    expect(result.x).toBeCloseTo(2);
    expect(result.y).toBeCloseTo(0);
  });

  test('should project onto non-unit vectors', () => {
    // Project (3, 4) onto (3, 0) = (3, 0)
    const v = { x: 3, y: 4 };
    const u = { x: 3, y: 0 };
    const result = project(v, u);
    expect(result.x).toBeCloseTo(3);
    expect(result.y).toBeCloseTo(0);
  });
});

describe('orthonormalize', () => {
  test('should orthonormalize two non-parallel 2D vectors', () => {
    // v1 = (1, 0), v2 = (1, 1)
    // After Gram-Schmidt: u1 = (1, 0), u2 = (0, 1)
    const vectors: Vec2[] = [
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    const result = orthonormalize(vectors);

    // First vector should be (1, 0)
    expect(result[0].x).toBeCloseTo(1);
    expect(result[0].y).toBeCloseTo(0);

    // Second vector should be normalized and orthogonal
    expect(result[1].x).toBeCloseTo(0, 5);
    expect(result[1].y).toBeCloseTo(1, 5);

    // Both should have magnitude 1
    expect(Math.sqrt(result[0].x ** 2 + result[0].y ** 2)).toBeCloseTo(1);
    expect(Math.sqrt(result[1].x ** 2 + result[1].y ** 2)).toBeCloseTo(1);
  });

  test('should handle three 2D vectors (third is dependent)', () => {
    // Third vector is linear combination of first two
    const vectors: Vec2[] = [
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ];
    const result = orthonormalize(vectors);

    // Should only return 2 vectors (dimension of space)
    expect(result.length).toBe(2);

    // Should be orthonormal
    expect(isOrthonormal(result)).toBe(true);
  });

  test('should handle parallel vectors (return only one)', () => {
    const vectors: Vec2[] = [
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ];
    const result = orthonormalize(vectors);

    // Should only return 1 vector (all parallel)
    expect(result.length).toBe(1);
    expect(result[0].x).toBeCloseTo(1);
    expect(result[0].y).toBeCloseTo(0);
  });
});

describe('project3D', () => {
  test('should project 3D vector onto another', () => {
    const v = { x: 1, y: 1, z: 1 };
    const u = { x: 1, y: 0, z: 0 };
    const result = project3D(v, u);
    expect(result.x).toBeCloseTo(1);
    expect(result.y).toBeCloseTo(0);
    expect(result.z).toBeCloseTo(0);
  });

  test('should project onto z-axis', () => {
    const v = { x: 3, y: 4, z: 5 };
    const u = { x: 0, y: 0, z: 1 };
    const result = project3D(v, u);
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(0);
    expect(result.z).toBeCloseTo(5);
  });
});

describe('orthonormalize3D', () => {
  test('should orthonormalize three 3D vectors', () => {
    const vectors: Vec3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 1, y: 1, z: 1 },
    ];
    const result = orthonormalize3D(vectors);

    // Should return 3 orthonormal vectors
    expect(result.length).toBe(3);

    // All should have magnitude 1
    result.forEach((v) => {
      const mag = Math.sqrt(v.x ** 2 + v.y ** 2 + v.z ** 2);
      expect(mag).toBeCloseTo(1);
    });

    // All should be mutually orthogonal
    expect(isOrthonormal3D(result)).toBe(true);
  });

  test('should handle dependent 3D vectors', () => {
    // Third vector is sum of first two
    const vectors: Vec3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 },
    ];
    const result = orthonormalize3D(vectors);

    // Should only return 2 vectors (third is dependent)
    expect(result.length).toBe(2);
    expect(isOrthonormal3D(result)).toBe(true);
  });

  test('should produce standard basis from standard input', () => {
    const vectors: Vec3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const result = orthonormalize3D(vectors);

    expect(result.length).toBe(3);
    expect(result[0].x).toBeCloseTo(1);
    expect(result[1].y).toBeCloseTo(1);
    expect(result[2].z).toBeCloseTo(1);
  });
});

describe('isOrthonormal', () => {
  test('should return true for orthonormal vectors', () => {
    const vectors: Vec2[] = [
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ];
    expect(isOrthonormal(vectors)).toBe(true);
  });

  test('should return false for non-orthogonal vectors', () => {
    const vectors: Vec2[] = [
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    expect(isOrthonormal(vectors)).toBe(false);
  });

  test('should return false for non-normalized vectors', () => {
    const vectors: Vec2[] = [
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ];
    expect(isOrthonormal(vectors)).toBe(false);
  });
});

describe('isOrthonormal3D', () => {
  test('should return true for orthonormal 3D vectors', () => {
    const vectors: Vec3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    expect(isOrthonormal3D(vectors)).toBe(true);
  });

  test('should return false for non-orthogonal 3D vectors', () => {
    const vectors: Vec3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    expect(isOrthonormal3D(vectors)).toBe(false);
  });
});
