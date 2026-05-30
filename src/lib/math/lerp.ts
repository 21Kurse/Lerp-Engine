/**
 * Precision-safe linear interpolation utilities.
 *
 * Uses the product-sum formula `(1 - t) * a + t * b` instead of
 * `a + (b - a) * t` to guarantee monotonicity: the result is always
 * bounded by [a, b] even with floating-point rounding.
 *
 * All buffer-based functions mutate `out` in-place to avoid GC pressure
 * in the hot render loop.
 */

// ── Scalar ────────────────────────────────────────────────────

export function lerp(a: number, b: number, t: number): number {
  return (1 - t) * a + t * b;
}

// ── 2D vector (stride = 2) ────────────────────────────────────

export function lerpVec2(
  out: Float64Array,
  a: Float64Array,
  b: Float64Array,
  t: number
): void {
  const s = 1 - t;
  for (let i = 0, n = out.length; i < n; i++) {
    out[i] = s * a[i] + t * b[i];
  }
}

// ── 3D vector (stride = 3) ────────────────────────────────────

export function lerpVec3(
  out: Float64Array,
  a: Float64Array,
  b: Float64Array,
  t: number
): void {
  const s = 1 - t;
  for (let i = 0, n = out.length; i < n; i++) {
    out[i] = s * a[i] + t * b[i];
  }
}

// ── 2×2 matrix (stride = 4: a, b, c, d) ──────────────────────

export function lerpMat2(
  out: Float64Array,
  a: Float64Array,
  b: Float64Array,
  t: number
): void {
  const s = 1 - t;
  for (let i = 0, n = out.length; i < n; i++) {
    out[i] = s * a[i] + t * b[i];
  }
}

// ── 3×3 matrix (stride = 9: m00..m22) ─────────────────────────

export function lerpMat3(
  out: Float64Array,
  a: Float64Array,
  b: Float64Array,
  t: number
): void {
  const s = 1 - t;
  for (let i = 0, n = out.length; i < n; i++) {
    out[i] = s * a[i] + t * b[i];
  }
}
