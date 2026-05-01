/**
 * Computes the 1-2-5 grid spacing for a given scale.
 * Uses the formula: rawSpacing = targetPixelSpacing / scale, then round to 1, 2, or 5 * magnitude.
 *
 * @param scale - The current zoom scale
 * @param targetPixelSpacing - Target spacing in pixels (default: 100)
 * @returns The grid spacing value (1, 2, or 5 * power of 10)
 */
export function niceStep(scale: number, targetPixelSpacing: number = 100): number {
  if (scale <= 0 || !isFinite(scale) || isNaN(scale)) {
    return 1;
  }

  const rawSpacing = targetPixelSpacing / scale;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawSpacing)));
  const normalized = rawSpacing / magnitude;

  // Round to nearest 1, 2, 5
  let step: number;
  if (normalized < 1.5) {
    step = 1;
  } else if (normalized < 3.5) {
    step = 2;
  } else if (normalized < 7.5) {
    step = 5;
  } else {
    step = 10;
  }

  return step * magnitude;
}
