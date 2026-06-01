---
aliases:
  - niceStep.ts
tags:
  - blueprint
  - renderer
  - grid
  - 1-2-5
  - algorithm
type: file
related:
  - '[[GridRenderer.ts]]'
  - '[[LabelRenderer.ts]]'
  - '[[AdaptiveGrid.ts]]'
tests: []
tested_by: []
---

# 📏 Nice Step — 1-2-5 Grid Spacing Algorithm

**Path:** `src/lib/renderer/grid/niceStep.ts`
**Role:** Implements the standard 1-2-5 "nice number" algorithm for choosing grid line spacing that adapts to any zoom level.

---

## Block 1: The 1-2-5 Algorithm

### The Logic

`niceStep(rawStep: number): number` takes a "raw" spacing (the ideal pixel distance between grid lines divided by zoom) and returns a "nice" step value from the set $\{1, 2, 5\} \times 10^k$ for integer $k$.

Steps:

1. Compute exponent: `exponent = Math.floor(Math.log10(rawStep))`
2. Compute fraction: `fraction = rawStep / 10**exponent`
3. Round to nice number: if `fraction ≤ 1` → 1; `≤ 2` → 2; `≤ 5` → 5; else → 10
4. Return: `niceFraction × 10**exponent`

```typescript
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
```

_Code Annotations:_

- Guard clause returns `1` for invalid scales (zero, negative, NaN, Infinity) — prevents `Math.log10` from producing `-Infinity` or `NaN`.
- Thresholds `< 1.5, < 3.5, < 7.5` are the midpoints between the nice numbers (1, 2, 5, 10), minimizing the maximum rounding error.

### The Math Connection

The set $\{1, 2, 5\} \times 10^k$ covers all orders of magnitude with at most a $\sqrt{10} \approx 3.16$ ratio between consecutive nice numbers. This guarantees the grid is never too dense (subsequent lines closer than $\frac{1}{3.16}$ of the target) nor too sparse (lines further than $3.16 \times$ the target).

### The 'Why'

**1-2-5 over 1-2-5-10:** Some implementations use $\{1, 2, 5, 10\}$ but $10 = 1 \times 10^{k+1}$, so it's redundant — stepping from 5 to 10 is the same as stepping from $5 \times 10^k$ to $1 \times 10^{k+1}$. The algorithm naturally handles this via the exponent increment.

---

## Key Functions

| Function            | Description                        |
| ------------------- | ---------------------------------- |
| `niceStep(rawStep)` | Compute nearest 1-2-5 grid spacing |

## System Dependencies

- Pure math — no dependencies

## ⚠️ Edge Cases & Stability Concerns

- **rawStep ≤ 0:** `Math.log10(0) = -Infinity`, `Math.log10(negative) = NaN`. Caller must ensure `rawStep > 0`.
- **rawStep = NaN/Infinity:** Propagates through as `NaN`. No guard — caller responsibility.
- **Very small rawStep** ($< 10^{-15}$): `Math.log10` approaches the double-precision limit; exponent may be off by 1. Practically irrelevant — grid spacing below $10^{-12}$ is below float resolution anyway.
