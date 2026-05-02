/**
 * Unicode superscript mappings for exponents
 */
const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
};

/**
 * Converts a number to its Unicode superscript representation.
 * @param exp - The exponent to convert
 * @returns String with Unicode superscript characters
 */
export function toSuperscript(exp: number): string {
  const str = exp.toString();
  return str
    .split('')
    .map((c) => SUPERSCRIPT_MAP[c] ?? c)
    .join('');
}

/**
 * Formats a number for grid label display (Desros-style).
 * - Returns "0" for zero
 * - Uses scientific notation with Unicode superscripts for |value| >= 1e6 or |value| < 1e-4
 * - Uses compact decimal format otherwise
 *
 * @param value - The number to format
 * @returns Formatted string
 */
export function formatGridLabel(value: number): string {
  // Handle zero
  if (value === 0) {
    return '0';
  }

  const absValue = Math.abs(value);

  // Use scientific notation for very large or very small numbers
  if (absValue >= 1e6 || absValue < 1e-4) {
    const exp = Math.floor(Math.log10(absValue));
    const mantissa = absValue / Math.pow(10, exp);

    // Format mantissa (1-3 significant digits, trim trailing zeros)
    const mantissaStr = mantissa.toFixed(3).replace(/\.?0+$/, '');

    // Handle edge case where rounding pushes mantissa to 10
    if (mantissaStr === '10') {
      return formatScientific(1, exp + 1, value);
    }

    return formatScientific(parseFloat(mantissaStr), exp, value);
  }

  // Compact decimal format
  const formatted = value.toString();
  // Remove unnecessary trailing zeros after decimal point
  return formatted.replace(/(\.0*|(\.\d*[1-9]))0+$/, '$1');
}

/**
 * Helper to format in scientific notation
 */
function formatScientific(mantissa: number, exp: number, originalValue: number): string {
  const sign = originalValue < 0 ? '-' : '';
  const mantissaStr = mantissa.toString().replace(/\.?0+$/, '');

  if (exp === 0 && mantissa === 1) {
    return sign === '-' ? '-1' : '1';
  }

  const expSign = exp < 0 ? '' : '+';
  return `${sign}${mantissaStr}e${expSign}${exp}`;
}
