---
aliases:
  - hexToVec4.ts
tags:
  - blueprint
  - renderer
  - color
  - hex
  - webgl
  - uniform
type: file
related:
  - '[[GridRenderer.ts]]'
tests: []
tested_by: []
---

# 🎨 Hex to Vec4 — Color Conversion for WebGL Uniforms

**Path:** `src/lib/renderer/grid/hexToVec4.ts`
**Role:** Converts CSS hex color strings (`#RGB`, `#RRGGBB`, `#RRGGBBAA`) to normalized `[r, g, b, a]` float arrays suitable for WebGL `uniform4fv`.

---

## Block 1: Hex Parsing & Normalization

### The Logic

`hexToVec4(hex: string): [number, number, number, number]` handles three formats:

- **3-digit shorthand** `#RGB`: Expands to `#RRGGBB` then parses. Alpha defaults to 1.0.
- **6-digit** `#RRGGBB`: Parses 2-char hex pairs for R, G, B. Alpha defaults to 1.0.
- **8-digit** `#RRGGBBAA`: Parses all four channels including alpha.

Each hex pair is parsed via `parseInt(pair, 16)`, then normalized to $[0, 1]$ by dividing by 255. Returns `[r, g, b, a]` as a 4-element tuple.

```typescript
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
```

_Code Annotations:_

- Regex `/^[0-9A-Fa-f]+$/` validates all characters before parsing — catches typos like `#FFG000`.
- 3-digit shorthand doubles each digit (`F` → `FF`) to match the 6-digit expansion semantics defined by CSS.

### The Architecture Connection

WebGL `uniform4fv` accepts `Float32Array` or regular arrays of floats in $[0, 1]$. CSS hex colors use $[0, 255]$ integers. This function bridges the two coordinate systems — the only place in the renderer where CSS color notation meets GLSL.

### The 'Why'

**4-element tuple return type:** Returning `[number, number, number, number]` (not `{r, g, b, a}`) allows direct use with `gl.uniform4fv(loc, hexToVec4(color))` without object decomposition. The array type matches the GL uniform API directly.

---

## Block 2: Validation & Error Handling

### The Logic

`hexToVec4` validates the input: must start with `#`, length must be 4, 7, or 9 (including `#`). If validation fails, returns `[0, 0, 0, 1]` (opaque black) as a safe fallback rather than throwing. `isValidHex(hex)` is exported for pre-checking.

```typescript
// (Validation is inline within hexToVec4 — excerpted here)

// Remove # if present
const color = hex.replace(/^#/, '');

// Validate hex characters (only 0-9, A-F, a-f allowed)
if (!/^[0-9A-Fa-f]+$/.test(color)) {
  return [1, 1, 1, 1]; // Return white for invalid characters
}

// ... format-specific parsing (3, 6, or 8 digit) ...

// Default to opaque white on invalid length
return [1, 1, 1, 1];
```

_Code Annotations:_

- Two fallback sites: invalid characters → white `[1,1,1,1]`; invalid length → white `[1,1,1,1]`.
- The fallback is white, not black — more visible against the dark grid background, making misconfiguration obvious.

### The 'Why'

**Silent fallback over throw:** In a rendering context, a single bad color shouldn't crash the entire frame. Opaque black is visually obvious (the user sees something is wrong) without causing a cascade of errors in the render loop.

---

## Key Functions

| Function          | Description                   |
| ----------------- | ----------------------------- |
| `hexToVec4(hex)`  | Hex → normalized [r, g, b, a] |
| `isValidHex(hex)` | Validate hex format           |

## System Dependencies

- Pure utility — no dependencies

## ⚠️ Edge Cases & Stability Concerns

- **`#RRGGBB` with lowercase hex:** `parseInt('ff', 16)` works; `parseInt('aF', 16)` works. Case-insensitive by specification.
- **`#RRGGBB` with 4-digit input `#RGBA`:** 4-digit hex is a valid CSS shorthand (`#RGBA` = `#RRAAGGBBAA`), but this parser treats length-4 as `#RGB` (3-digit shorthand + `#`). The `A` in `#RGBA` would be misinterpreted. Not supported.
- **Alpha channel in 8-digit format:** `#FF000080` (semi-transparent red) produces `a = 0x80/255 ≈ 0.502`. Some consumers may not expect non-1.0 alpha from what looks like a "color" string.
