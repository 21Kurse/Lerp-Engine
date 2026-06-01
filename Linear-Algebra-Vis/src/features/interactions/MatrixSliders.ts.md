---
aliases:
  - MatrixSliders.ts
tags:
  - blueprint
  - feature
  - linear-algebra
  - interaction
  - slider
  - matrix-editor
  - dom
type: file
related:
  - '[[matrix2x2.ts]]'
  - '[[matrix3x3.ts]]'
tests: []
tested_by: []
---

# 🎚️ Matrix Sliders — Interactive Matrix Editor

**Path:** `src/features/interactions/MatrixSliders.ts`
**Role:** Provides DOM range-slider UI for interactively modifying 2×2 or 3×3 matrix entries with real-time value display, bounds, and change callbacks.

---

## Block 1: DOM Slider Construction

### The Logic

`MatrixSliders` creates `<input type="range">` elements for each matrix entry. For 2×2: sliders for `a, b, c, d` in a 2-column CSS grid. For 3×3: sliders for `m00–m22` in a 3-column grid. Each slider group contains: a label (e.g., `a (0,0)`), the range input, and a value display. `config` controls `min/max` (default ±5), `step` (default 0.1), orientation, accent color, and visibility of labels/values.

```typescript
export class MatrixSliders {
  private container: HTMLElement | null;
  private sliders: Map<string, HTMLInputElement>;
  private labels: Map<string, HTMLElement>;
  private config: Required<MatrixSliderConfig>;
  private onChange: SliderCallback | null;
  private matrix: Mat2x2 | Matrix3x3 | null;
  private matrixType: '2x2' | '3x3';

  constructor(
    container: HTMLElement | null,
    config?: Partial<MatrixSliderConfig>,
    onChange?: SliderCallback
  ) {
    this.container = container ?? null;
    this.sliders = new Map();
    this.labels = new Map();
    this.onChange = onChange ?? null;
    this.matrix = null;
    this.matrixType = '2x2';
    this.config = {
      showLabels: config?.showLabels ?? true,
      showValue: config?.showValue ?? true,
      showGrid: config?.showGrid ?? true,
      min: config?.min ?? -5,
      max: config?.max ?? 5,
      step: config?.step ?? 0.1,
      orientation: config?.orientation ?? 'horizontal',
      color: config?.color ?? '#3498db',
    };
  }

  private createSliderGroup(
    element: string,
    label: string,
    value: number,
    container: HTMLElement
  ): HTMLElement {
    const group = document.createElement('div');
    // ... group styling: flex-col, gap 4px, padding, bg, rounded, shadow

    // Label
    if (this.config.showLabels) {
      const labelEl = document.createElement('span');
      labelEl.textContent = label;
      // ... label styling: 12px, #666, font-weight 500
      group.appendChild(labelEl);
    }

    // Slider
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = String(this.config.min);
    slider.max = String(this.config.max);
    slider.step = String(this.config.step);
    slider.value = String(value);
    slider.addEventListener('input', (e) => {
      const newValue = parseFloat((e.target as HTMLInputElement).value);
      this.setElement(element, newValue);
    });
    this.sliders.set(element, slider);
    group.appendChild(slider);

    // Value display
    if (this.config.showValue) {
      /* ... value span with .toFixed(2) ... */
    }
    return group;
  }
}
```

_Code Annotations:_

- The constructor defaults `container` to `null` and `onChange` to `null` — the instance can exist detached from the DOM until `setMatrix` + `render` binds it.
- `createSliderGroup` captures `element` in the `input` event listener's closure — each slider's callback writes to the correct matrix key.

### The Architecture Connection

The slider maps directly to matrix entry: sliding changes the value in-place on the bound matrix object, then fires the `SliderCallback` with `{ element, oldValue, newValue }`. The parent component re-renders the visualization on each change — creating a live-editing experience.

### The 'Why'

**In-place mutation with callback:** The slider writes directly to `matrix[element]` rather than creating a new matrix object. This avoids allocation on every slider drag event (fires ~60×/sec during drag). The callback signals the parent to recompute derived values (det, eigenvalues) from the mutated matrix.

---

## Block 2: Matrix Binding & Type Detection

### The Logic

`setMatrix(matrix, autoRender?)` stores the matrix and detects type via `'m00' in matrix` (3×3 has `m00`, 2×2 doesn't). `getMatrix()` returns the current reference. `setElement(element, value)` writes a single entry and updates the slider position. `reset()` replaces the matrix with the identity (2×2 or 3×3).

```typescript
setMatrix(matrix: Mat2x2 | Matrix3x3, autoRender: boolean = true): void {
  this.matrix = matrix;
  this.matrixType = 'm00' in matrix ? '3x3' : '2x2';
  if (autoRender) {
    this.render();
  }
}

getMatrix(): Mat2x2 | Matrix3x3 | null {
  return this.matrix;
}

setElement(element: string, value: number): void {
  if (!this.matrix) return;

  const oldValue = this.matrix[element as keyof typeof this.matrix];
  (this.matrix as any)[element] = value;

  // Update slider UI
  const slider = this.sliders.get(element);
  if (slider) {
    slider.value = String(value);
  }

  // Trigger callback
  if (this.onChange && oldValue !== value) {
    this.onChange({ element, oldValue, newValue: value });
  }
}

reset(): void {
  if (this.matrixType === '2x2') {
    this.matrix = { id: 'identity-2x2', name: 'I', a: 1, b: 0, c: 0, d: 1, color: this.config.color };
  } else {
    this.matrix = { id: 'identity-3x3', name: 'I', m00: 1, m01: 0, m02: 0,
      m10: 0, m11: 1, m12: 0, m20: 0, m21: 0, m22: 1, color: this.config.color };
  }
  this.render();
}
```

_Code Annotations:_

- `'m00' in matrix` is the same type discriminant used across the codebase (see `TransformationPresets.addCustomPreset`) — consistent 2×2/3×3 detection without a wrapper type.
- `setElement` both mutates the matrix in-place and syncs the slider's `value` property, keeping the DOM and data model in lockstep.
- `onChange` fires only when `oldValue !== value`, preventing redundant callbacks on no-op updates.

### The Architecture Connection

The `'m00' in matrix` type discriminant matches the same convention used by `TransformationPresets`. This ensures consistent 2×2/3×3 detection across the codebase without a wrapper type or dimension field.

### The 'Why'

**`autoRender = true` default:** When `setMatrix` is called (e.g., switching which matrix the slider controls), the UI must rebuild the slider layout. Defaulting `autoRender` to `true` ensures the visual state is always in sync; callers must explicitly opt out of re-rendering.

---

## Block 3: Slider Lifecycle & Cleanup

### The Logic

`render()` clears the container (`innerHTML = ''`), rebuilds all slider groups from the current matrix, and appends to the container. `destroy()` clears the container, nulls references, and removes all event listeners (by clearing the Maps that hold the slider elements). The `onChange` callback is set to `null`.

```typescript
render(): void {
  if (!this.container || !this.matrix) return;

  this.container.innerHTML = '';
  this.sliders.clear();
  this.labels.clear();

  const wrapper = document.createElement('div');
  wrapper.className = 'matrix-sliders';
  wrapper.style.display = 'grid';
  wrapper.style.gap = '12px';
  wrapper.style.padding = '16px';
  wrapper.style.backgroundColor = '#f8f9fa';
  wrapper.style.borderRadius = '8px';

  if (this.matrixType === '2x2') {
    this.render2x2Sliders(wrapper);
  } else {
    this.render3x3Sliders(wrapper);
  }

  this.container.appendChild(wrapper);
}

destroy(): void {
  if (this.container) {
    this.container.innerHTML = '';
  }
  this.sliders.clear();
  this.labels.clear();
  this.onChange = null;
  this.matrix = null;
}
```

_Code Annotations:_

- `render()` does a full teardown-rebuild: clearing `innerHTML` removes all DOM nodes and their event listeners; `sliders.clear()` / `labels.clear()` drops all Map entries so closures referencing stale elements are garbage-collected.
- `destroy()` additionally nulls `matrix` and `onChange` — after destroy, any call to `setElement` or `render` becomes a no-op (guards check for null).

### The 'Why'

**Full re-render on `setMatrix`:** Rather than updating `min`/`max`/`value` on existing sliders, `render()` destroys and recreates them. This is simpler and avoids stale event listeners — each `input` listener captures the `element` name in its closure. Recreating ensures the closure binds to the correct element.

---

## Key Functions & Methods

| Method                               | Description                     |
| ------------------------------------ | ------------------------------- |
| `setMatrix(matrix, autoRender?)`     | Bind matrix and rebuild sliders |
| `getMatrix()`                        | Get current matrix reference    |
| `setElement(element, value)`         | Update single entry + slider    |
| `getElement(element)`                | Read single entry value         |
| `reset()`                            | Replace with identity matrix    |
| `render()`                           | Full DOM rebuild of sliders     |
| `getConfig()` / `setConfig(partial)` | Configuration access            |
| `setOnChange(callback)`              | Set change callback             |
| `destroy()`                          | Clean up DOM and references     |

## System Dependencies

- DOM API: `document.createElement`, `HTMLInputElement`
- `Mat2x2` from `../../lib/math/types`
- `Matrix3x3` from `../../types/index`
- `nextMatrixName`, `MATRIX_COLORS` from `../../types/index`

## ⚠️ Edge Cases & Stability Concerns

- **Step precision vs. display:** `step = 0.1` but `value.toFixed(2)` displays two decimals. Dragging to `1.1000000000000001` shows `1.10` — correct for display but the underlying value has float noise.
- **No input validation:** `setElement('a', NaN)` writes `NaN` to the matrix with no guard. The slider will fail to render `NaN` (shows empty), and downstream computations will propagate `NaN`.
- **Reference sharing:** `getMatrix()` returns the same object reference that the slider mutates. If the caller stores this reference elsewhere, both see the mutations — intended for reactivity but can cause unintended side effects.
