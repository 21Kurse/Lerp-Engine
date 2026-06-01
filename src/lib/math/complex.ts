/**
 * Complex number represented as real and imaginary parts.
 */
export interface Complex {
  re: number;
  im: number;
}

/**
 * Create a complex number from real and imaginary parts.
 * @param re - Real part
 * @param im - Imaginary part
 * @returns Complex number
 */
export function create(re: number, im: number): Complex {
  return { re, im };
}

/**
 * Add two complex numbers.
 * (a + bi) + (c + di) = (a + c) + (b + d)i
 * @param a - First complex number
 * @param b - Second complex number
 * @returns Sum of a and b
 */
export function add(a: Complex, b: Complex): Complex {
  return {
    re: a.re + b.re,
    im: a.im + b.im,
  };
}

/**
 * Subtract complex number b from a.
 * (a + bi) - (c + di) = (a - c) + (b - d)i
 * @param a - First complex number
 * @param b - Second complex number
 * @returns Difference a - b
 */
export function subtract(a: Complex, b: Complex): Complex {
  return {
    re: a.re - b.re,
    im: a.im - b.im,
  };
}

/**
 * Multiply two complex numbers.
 * (a + bi)(c + di) = (ac - bd) + (ad + bc)i
 * @param a - First complex number
 * @param b - Second complex number
 * @returns Product of a and b
 */
export function multiply(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

/**
 * Divide complex number a by b.
 * (a + bi)/(c + di) = [(ac + bd) + (bc - ad)i] / (c² + d²)
 * @param a - Numerator
 * @param b - Denominator
 * @returns Quotient a / b
 */
export function divide(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) {
    throw new Error('Division by zero in complex division');
  }
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

/**
 * Magnitude (absolute value) of complex number.
 * |z| = sqrt(re² + im²)
 * @param z - Complex number
 * @returns Magnitude
 */
export function magnitude(z: Complex): number {
  return Math.sqrt(z.re * z.re + z.im * z.im);
}

/**
 * Argument (angle) of complex number in radians.
 * arg(z) = atan2(im, re)
 * @param z - Complex number
 * @returns Angle in radians (-π to π)
 */
export function argument(z: Complex): number {
  return Math.atan2(z.im, z.re);
}

/**
 * Complex exponential e^(i*θ).
 * Euler's formula: e^(iθ) = cos(θ) + i*sin(θ)
 * @param theta - Angle in radians
 * @returns Complex number on unit circle
 */
export function exp(theta: number): Complex {
  return {
    re: Math.cos(theta),
    im: Math.sin(theta),
  };
}

/**
 * Convert polar form (r, θ) to Cartesian coordinates.
 * z = r * e^(i*θ) = r*cos(θ) + i*r*sin(θ)
 * @param r - Magnitude
 * @param theta - Angle in radians
 * @returns Complex number in Cartesian form
 */
export function polarToCartesian(r: number, theta: number): Complex {
  return {
    re: r * Math.cos(theta),
    im: r * Math.sin(theta),
  };
}

/**
 * Conjugate of complex number.
 * conjugate(a + bi) = a - bi
 * @param z - Complex number
 * @returns Conjugate
 */
export function conjugate(z: Complex): Complex {
  return { re: z.re, im: -z.im };
}

/**
 * Convert e^(i*θ) to a 2x2 rotation matrix.
 * R(θ) = [cos θ, -sin θ]
 *        [sin θ,  cos θ]
 * @param theta - Angle in radians
 * @returns 2x2 rotation matrix
 */
export function toRotationMatrix(theta: number): {
  a: number;
  b: number;
  c: number;
  d: number;
} {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  return {
    a: cos,
    b: -sin,
    c: sin,
    d: cos,
  };
}

/**
 * Convert Cartesian to polar form.
 * @param z - Complex number
 * @returns Tuple of [magnitude, angle in radians]
 */
export function toPolar(z: Complex): [number, number] {
  return [magnitude(z), argument(z)];
}

/**
 * Raise complex number to a real power.
 * Uses formula: z^n = |z|^n * e^(i*n*arg(z))
 * @param z - Base complex number
 * @param n - Real exponent
 * @returns z^n
 */
export function power(z: Complex, n: number): Complex {
  const [r, theta] = toPolar(z);
  const newR = Math.pow(r, n);
  const newTheta = theta * n;
  return polarToCartesian(newR, newTheta);
}

// ── Zero-GC Buffer Methods ────────────────────────────────────

/** Add z1 + z2 directly into Float64Array at offset */
export function addBuf(
  out: Float64Array,
  offset: number,
  re1: number,
  im1: number,
  re2: number,
  im2: number
): void {
  out[offset] = re1 + re2;
  out[offset + 1] = im1 + im2;
}

/** Multiply z1 * z2 directly into Float64Array at offset */
export function multiplyBuf(
  out: Float64Array,
  offset: number,
  re1: number,
  im1: number,
  re2: number,
  im2: number
): void {
  out[offset] = re1 * re2 - im1 * im2;
  out[offset + 1] = re1 * im2 + im1 * re2;
}

/** Square z^2 directly into Float64Array at offset */
export function squareBuf(out: Float64Array, offset: number, re: number, im: number): void {
  out[offset] = re * re - im * im;
  out[offset + 1] = 2 * re * im;
}

/** Exponential e^z directly into Float64Array at offset */
export function expBuf(out: Float64Array, offset: number, re: number, im: number): void {
  const e_x = Math.exp(re);
  out[offset] = e_x * Math.cos(im);
  out[offset + 1] = e_x * Math.sin(im);
}

/** Invert 1/z directly into Float64Array at offset */
export function invertBuf(out: Float64Array, offset: number, re: number, im: number): void {
  const denom = re * re + im * im;
  if (denom === 0) {
    out[offset] = 0;
    out[offset + 1] = 0;
  } else {
    out[offset] = re / denom;
    out[offset + 1] = -im / denom;
  }
}
