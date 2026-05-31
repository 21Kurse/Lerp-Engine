---
aliases:
  - formatGridLabel.ts
tags:
  - blueprint
  - renderer
  - grid
  - labels
  - string-processing
  - graphics
type: file
related:
  - '[[LabelRenderer.ts]]'
  - '[[niceStep.ts]]'
tests: []
tested_by: []
---

# 🎨 Grid Label Formatter

**Path:** `src/lib/renderer/grid/formatGridLabel.ts`  
**Role:** Utility functions to format numerical axis labels on 2D and 3D grids using Desros-style compact decimal formats or scientific notation with Unicode superscripts.  
**🧠 Graphics & Rendering Pipeline:** Converts raw numeric coordinate tick markers along axes into display strings. It formats values to fit within screen margins and prevent labels from overlapping on high zoom levels.

---

## Pipeline & State Architecture

Label formatting is integrated directly into the text layout pass:

- **Display Conversions:** Values are formatted using scientific notation for numbers $\ge 10^6$ or $< 10^{-4}$ to keep labels compact.
- **Garbage Collection (GC) Mitigation:** Avoids DOM layout updates and updates labels directly on Canvas 2D contexts or WebGL texture maps.

---

## Block 1: Superscript Mappings & Unicode Helpers

### The Logic

```typescript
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
```

_Code Annotations:_ `SUPERSCRIPT_MAP` maps standard digits to Unicode superscript characters. `toSuperscript` splits and maps exponents to superscript characters.

### The Render Pipeline & State Flow

1. **String Conversion:** Exponents are formatted as superscript strings to display tidy scientific notation on tick marks.
2. **Dynamic Generation:** Builds label strings during label ticks.

### The 'Why' (Memory & GPU Efficiency)

- **Avoiding HTML Layouts:** Using Unicode characters directly in the canvas font avoids the need to position HTML elements for superscripts, rendering text in a single draw pass.

---

## Block 2: Grid Label Formatting Core

### The Logic

```typescript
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
```

_Code Annotations:_ `formatGridLabel` handles rounding, selects representation types, and formats coordinates. `formatScientific` constructs scientific notation strings.

### The Render Pipeline & State Flow

1. **Precision Adjustments:** Converts raw coordinates into compact strings.
2. **Text Rendering:** Feeds formatted labels into canvas drawing methods (`ctx.fillText`).

### The 'Why' (Memory & GPU Efficiency)

- **Trim String Allocations:** Optimizes string formatting to avoid unnecessary text measurements and layout operations during rendering.

---

## ⚠️ Rendering Bottlenecks & Stability Concerns

- **RegExp Overhead:** String replacement rules (`replace(/(\.0*|(\.\d*[1-9]))0+$/, '$1')`) introduce minor regex overhead when formatting multiple tick labels. Caching common values avoids processing on every frame.
- **Exponent Rounding Edge Cases:** Underflow and rounding errors (e.g. 9.999 rounding to 10) are handled explicitly to prevent malformed label outputs.
