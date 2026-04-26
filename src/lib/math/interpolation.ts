/**
 * Linear interpolation between two values.
 * @param start - Starting value
 * @param end - Ending value
 * @param t - Interpolation factor (0 to 1)
 * @returns Interpolated value
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/**
 * Ease-in-out cubic easing function (smooth S-curve).
 * Starts slow, accelerates through the middle, then slows down.
 * @param t - Time factor (0 to 1)
 * @returns Eased value
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Elastic easing for bounce effect.
 * @param t - Time factor (0 to 1)
 * @returns Eased value with elastic overshoot
 */
export function easeOutElastic(t: number): number {
  const c4 = (2 * Math.PI) / 3;
  return t === 0
    ? 0
    : t === 1
      ? 1
      : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

/**
 * 2x2 matrix type for interpolation.
 */
type Mat2x2 = {
  a: number;
  b: number;
  c: number;
  d: number;
};

/**
 * 2D vector type.
 */
type Vec2 = {
  x: number;
  y: number;
};

/**
 * 3D vector type.
 */
type Vec3 = {
  x: number;
  y: number;
  z: number;
};

/**
 * Interpolate between two 2x2 matrices.
 * @param from - Starting matrix
 * @param to - Target matrix
 * @param t - Interpolation factor (0 to 1)
 * @returns Interpolated matrix
 */
export function lerpMatrix(from: Mat2x2, to: Mat2x2, t: number): Mat2x2 {
  return {
    a: lerp(from.a, to.a, t),
    b: lerp(from.b, to.b, t),
    c: lerp(from.c, to.c, t),
    d: lerp(from.d, to.d, t),
  };
}

/**
 * Interpolate between two 2D vectors.
 * @param from - Starting vector
 * @param to - Target vector
 * @param t - Interpolation factor (0 to 1)
 * @returns Interpolated vector
 */
export function lerpVectors(from: Vec2, to: Vec2, t: number): Vec2 {
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
  };
}

/**
 * Interpolate between two 3D vectors.
 * @param from - Starting vector
 * @param to - Target vector
 * @param t - Interpolation factor (0 to 1)
 * @returns Interpolated vector
 */
export function lerpVectors3D(from: Vec3, to: Vec3, t: number): Vec3 {
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    z: lerp(from.z, to.z, t),
  };
}
