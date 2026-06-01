import * as complex from '../math/complex';

/**
 * Prepares the start and end Float64Array buffers for a complex conformal mapping transition.
 * Loops through a flat coordinate array (stride 2: [x, y, x, y, ...]) and applies the mapping
 * function in-place into the output buffer to avoid Garbage Collection.
 *
 * @param gridPoints Input array of raw grid intersection coordinates (stride 2).
 * @param funcType The conformal mapping function name ('square', 'exp', 'invert', 'none').
 * @param outStartBuffer The output buffer where raw starting coordinates are copied.
 * @param outEndBuffer The output buffer where the mapped coordinates are written.
 */
export function prepareComplexTransition(
  gridPoints: Float64Array,
  funcType: string,
  outStartBuffer: Float64Array,
  outEndBuffer: Float64Array
): void {
  for (let i = 0; i < gridPoints.length; i += 2) {
    const re = gridPoints[i];
    const im = gridPoints[i + 1];

    // Original starting position
    outStartBuffer[i] = re;
    outStartBuffer[i + 1] = im;

    // Conformal mapped position
    if (funcType === 'square') {
      complex.squareBuf(outEndBuffer, i, re, im);
    } else if (funcType === 'exp') {
      complex.expBuf(outEndBuffer, i, re, im);
    } else if (funcType === 'invert') {
      complex.invertBuf(outEndBuffer, i, re, im);
    } else {
      // Identity / none
      outEndBuffer[i] = re;
      outEndBuffer[i + 1] = im;
    }
  }
}
