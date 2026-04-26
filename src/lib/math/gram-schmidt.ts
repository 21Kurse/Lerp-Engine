/**
 * Modified Gram-Schmidt orthonormalization.
 * Uses the numerically stable modified version instead of classical.
 */

type Vec2 = { x: number; y: number };
type Vec3 = { x: number; y: number; z: number };

/**
 * Dot product of two 2D vectors.
 */
function dot2(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

/**
 * Dot product of two 3D vectors.
 */
function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Project vector v onto vector u.
 * proj_u(v) = (v · u) / (u · u) * u
 * @param v - Vector to project
 * @param u - Vector to project onto
 * @returns Projection of v onto u
 */
export function project(v: Vec2, u: Vec2): Vec2 {
  const factor = dot2(v, u) / dot2(u, u);
  return { x: u.x * factor, y: u.y * factor };
}

/**
 * Project 3D vector v onto vector u.
 * @param v - Vector to project
 * @param u - Vector to project onto
 * @returns Projection of v onto u
 */
export function project3D(v: Vec3, u: Vec3): Vec3 {
  const factor = dot3(v, u) / dot3(u, u);
  return { x: u.x * factor, y: u.y * factor, z: u.z * factor };
}

/**
 * Subtract two 2D vectors.
 */
function sub2(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

/**
 * Subtract two 3D vectors.
 */
function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Normalize a 2D vector.
 */
function normalize2(v: Vec2): Vec2 {
  const mag = Math.sqrt(dot2(v, v));
  if (mag < 1e-10) {
    return { x: 0, y: 0 };
  }
  return { x: v.x / mag, y: v.y / mag };
}

/**
 * Normalize a 3D vector.
 */
function normalize3(v: Vec3): Vec3 {
  const mag = Math.sqrt(dot3(v, v));
  if (mag < 1e-10) {
    return { x: 0, y: 0, z: 0 };
  }
  return { x: v.x / mag, y: v.y / mag, z: v.z / mag };
}

/**
 * Modified Gram-Schmidt orthonormalization for 2D vectors.
 *
 * This is numerically more stable than the classical version because
 * it orthogonalizes against each previously computed vector immediately,
 * rather than computing all projections from the original vectors.
 *
 * Algorithm:
 * 1. For each input vector v_i:
 *    a. Start with u = v_i
 *    b. For each previous orthonormal vector e_j:
 *       - Subtract proj_ej(u) from u
 *    c. Normalize u to get e_i
 *
 * @param vectors - Input vectors to orthonormalize
 * @returns Orthonormal basis vectors (may be fewer if input contains linear dependencies)
 */
export function orthonormalize(vectors: Vec2[]): Vec2[] {
  const result: Vec2[] = [];

  for (let i = 0; i < vectors.length; i++) {
    let current = { ...vectors[i] };

    // Modified Gram-Schmidt: orthogonalize against each previous vector
    for (let j = 0; j < result.length; j++) {
      const proj = project(current, result[j]);
      current = sub2(current, proj);
    }

    // Normalize
    const mag = Math.sqrt(dot2(current, current));
    if (mag > 1e-10) {
      result.push({ x: current.x / mag, y: current.y / mag });
    }
  }

  return result;
}

/**
 * Modified Gram-Schmidt orthonormalization for 3D vectors.
 * @param vectors - Input vectors to orthonormalize
 * @returns Orthonormal basis vectors
 */
export function orthonormalize3D(vectors: Vec3[]): Vec3[] {
  const result: Vec3[] = [];

  for (let i = 0; i < vectors.length; i++) {
    let current = { ...vectors[i] };

    // Modified Gram-Schmidt: orthogonalize against each previous vector
    for (let j = 0; j < result.length; j++) {
      const proj = project3D(current, result[j]);
      current = sub3(current, proj);
    }

    // Normalize
    const mag = Math.sqrt(dot3(current, current));
    if (mag > 1e-10) {
      result.push({ x: current.x / mag, y: current.y / mag, z: current.z / mag });
    }
  }

  return result;
}

/**
 * Check if a set of 2D vectors are orthonormal (for testing).
 * @param vectors - Vectors to check
 * @returns True if orthonormal
 */
export function isOrthonormal(vectors: Vec2[]): boolean {
  const epsilon = 1e-10;

  for (let i = 0; i < vectors.length; i++) {
    // Check magnitude is 1
    const mag = Math.sqrt(dot2(vectors[i], vectors[i]));
    if (Math.abs(mag - 1) > epsilon) {
      return false;
    }

    // Check orthogonality with all others
    for (let j = i + 1; j < vectors.length; j++) {
      if (Math.abs(dot2(vectors[i], vectors[j])) > epsilon) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Check if a set of 3D vectors are orthonormal (for testing).
 * @param vectors - Vectors to check
 * @returns True if orthonormal
 */
export function isOrthonormal3D(vectors: Vec3[]): boolean {
  const epsilon = 1e-10;

  for (let i = 0; i < vectors.length; i++) {
    // Check magnitude is 1
    const mag = Math.sqrt(dot3(vectors[i], vectors[i]));
    if (Math.abs(mag - 1) > epsilon) {
      return false;
    }

    // Check orthogonality with all others
    for (let j = i + 1; j < vectors.length; j++) {
      if (Math.abs(dot3(vectors[i], vectors[j])) > epsilon) {
        return false;
      }
    }
  }

  return true;
}
