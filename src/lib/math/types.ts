/**
 * Common type definitions for linear algebra operations.
 */

/**
 * 2x2 Matrix representation.
 * [a  b]
 * [c  d]
 */
export interface Mat2x2 {
  a: number; // (0,0) - top-left
  b: number; // (0,1) - top-right
  c: number; // (1,0) - bottom-left
  d: number; // (1,1) - bottom-right
}

/**
 * 2D Vector with x and y components.
 */
export interface Vec2 {
  x: number;
  y: number;
}

/**
 * 3D Vector with x, y, and z components.
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * 4D Vector with x, y, z, and w components.
 */
export interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

/**
 * Complex number representation.
 */
export interface Complex {
  re: number; // Real part
  im: number; // Imaginary part
}
