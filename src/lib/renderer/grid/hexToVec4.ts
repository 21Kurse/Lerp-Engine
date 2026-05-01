/**
 * Converts a hex color string to a normalized RGBA vector.
 * Supports #RRGGBB, #RGB, and #RRGGBBAA formats.
 * @param hex - Hex color string (e.g., "#FF0000" or "#F00")
 * @returns Normalized [r, g, b, a] vector with values in [0, 1]
 */
export function hexToVec4(hex: string): [number, number, number, number] {
  // Remove # if present
  const color = hex.replace(/^#/, '');

  // Validate hex characters (only 0-9, A-F, a-f allowed)
  if (!/^[0-9A-Fa-f]+$/.test(color)) {
    return [1, 1, 1, 1]; // Return white for invalid characters
  }

  if (color.length === 3) {
    // #RGB format - expand to #RRGGBB
    const r = parseInt(color[0] + color[0], 16);
    const g = parseInt(color[1] + color[1], 16);
    const b = parseInt(color[2] + color[2], 16);
    return [r / 255, g / 255, b / 255, 1];
  }

  if (color.length === 6) {
    // #RRGGBB format
    const r = parseInt(color.slice(0, 2), 16);
    const g = parseInt(color.slice(2, 4), 16);
    const b = parseInt(color.slice(4, 6), 16);
    return [r / 255, g / 255, b / 255, 1];
  }

  if (color.length === 8) {
    // #RRGGBBAA format
    const r = parseInt(color.slice(0, 2), 16);
    const g = parseInt(color.slice(2, 4), 16);
    const b = parseInt(color.slice(4, 6), 16);
    const a = parseInt(color.slice(6, 8), 16);
    return [r / 255, g / 255, b / 255, a / 255];
  }

  // Default to opaque white on invalid length
  return [1, 1, 1, 1];
}
