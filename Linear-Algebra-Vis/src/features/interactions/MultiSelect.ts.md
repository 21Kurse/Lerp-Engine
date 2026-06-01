---
aliases:
  - MultiSelect.ts
tags:
  - blueprint
  - feature
  - interaction
  - selection
  - box-select
  - shift-click
  - group-operations
type: file
related:
  - '[[SnapToMath.ts]]'
  - '[[types/index.ts]]'
tests: []
tested_by: []
---

# ☑️ Multi Select — Box & Shift-Click Selection

**Path:** `src/features/interactions/MultiSelect.ts`
**Role:** Manages multi-selection of vectors and matrices via box/drag selection and shift-click, with group operations and visual selection feedback.

---

## Block 1: Box Selection Mechanics

### The Logic

`MultiSelect` uses a `Set<string>` for selected IDs and an overlay `<div>` for the selection box visualization. `startBoxSelect(clientX, clientY, shiftKey)` records the drag start and shows the overlay. `updateBoxSelect(clientX, clientY)` resizes the overlay rectangle (handles negative-dimension drag via `Math.min/max`). `endBoxSelect(items, getItemPosition)` tests which items' screen positions fall inside the box rectangle and adds them to the selection.

```typescript
export class MultiSelect {
  private selectedIds: Set<string>;
  private selectionBox: SelectionBox | null;
  private isDragging: boolean;
  // ... dragStartX/Y, config, callbacks, container, overlay

  startBoxSelect(clientX: number, clientY: number, isShiftKey: boolean = false): void {
    if (!this.config.enableBoxSelect || !this.selectionOverlay) return;

    const rect = this.container?.getBoundingClientRect();
    if (!rect) return;

    this.dragStartX = clientX - rect.left;
    this.dragStartY = clientY - rect.top;
    this.isDragging = true;
    this.selectionBox = { x: this.dragStartX, y: this.dragStartY, width: 0, height: 0 };

    this.selectionOverlay.style.display = 'block';
    this.selectionOverlay.style.left = `${this.dragStartX}px`;
    // ... top, width=0, height=0

    if (!isShiftKey && this.config.enableShiftClick) {
      this.clearSelection();
    }
  }

  updateBoxSelect(clientX: number, clientY: number): void {
    if (!this.isDragging || !this.selectionBox || !this.selectionOverlay) return;

    const rect = this.container?.getBoundingClientRect();
    if (!rect) return;

    const currentX = clientX - rect.left;
    const currentY = clientY - rect.top;
    const minX = Math.min(this.dragStartX, currentX);
    const minY = Math.min(this.dragStartY, currentY);
    const maxX = Math.max(this.dragStartX, currentX);
    const maxY = Math.max(this.dragStartY, currentY);

    this.selectionBox = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    // ... update overlay left/top/width/height
  }

  endBoxSelect(
    items: SelectableItem[],
    getItemPosition: (item: SelectableItem) => { x: number; y: number }
  ): string[] {
    // ... hide overlay, test each item's position against selectionBox,
    //     add newly selected IDs, trigger onChange, return newlySelected
  }
}
```

_Code Annotations:_

- `clientX/Y` is converted from viewport to container-local coordinates via `getBoundingClientRect()` on every event — handles containers that aren't at (0,0).
- `Math.min/max` normalizes the box so dragging in any direction (up-left, down-right, etc.) always produces a valid rectangle.
- Non-shift start clears previous selection; shift-start preserves it for additive box selection.

### The Architecture Connection

Box selection is a 2D spatial query: given a rectangle in screen coordinates, find all items whose rendered positions are inside. The `getItemPosition` callback decouples the selector from the rendering system — the selector doesn't need to know how items map to screen positions.

### The 'Why'

**Overlay div for selection rectangle:** Drawing the selection box with a DOM element (positioned absolutely, `pointerEvents: none`) keeps it independent of the canvas/WebGL rendering. The box appears above all content without interfering with mouse events on the canvas.

---

## Block 2: Shift-Click & Selection State

### The Logic

`toggleItemSelection(id, shiftKey)`: with Shift, toggles the ID in the set (add if absent, remove if present). Without Shift, clears all others and selects only this item (single-select behavior). `selectAll(ids)`, `invertSelection(allIds)`, and `clearSelection()` provide bulk operations. `getSelectedIds()` returns `Array.from(this.selectedIds)`.

```typescript
toggleItemSelection(itemId: string, isShiftKey: boolean = false): boolean {
  if (!this.config.enableShiftClick) return false;

  const isSelected = this.selectedIds.has(itemId);
  let changed = false;

  if (isShiftKey) {
    if (isSelected) {
      this.selectedIds.delete(itemId);
      changed = true;
    } else {
      this.selectedIds.add(itemId);
      changed = true;
    }
  } else {
    // Single click - clear all, select only this
    if (!isSelected) {
      this.selectedIds.clear();
      this.selectedIds.add(itemId);
      changed = true;
    }
  }

  if (changed && this.onChange) {
    this.onChange(Array.from(this.selectedIds));
  }
  return changed;
}

clearSelection(): void {
  if (this.selectedIds.size > 0) {
    this.selectedIds.clear();
    if (this.onChange) { this.onChange([]); }
  }
}

invertSelection(allItemIds: string[]): void {
  const newSelection = new Set<string>();
  allItemIds.forEach((id) => {
    if (!this.selectedIds.has(id)) { newSelection.add(id); }
  });
  this.selectedIds = newSelection;
  if (this.onChange) { this.onChange(Array.from(this.selectedIds)); }
}
```

_Code Annotations:_

- Shift-click toggles (symmetric difference with `{itemId}`); non-shift click replaces the entire selection — standard OS file-selection semantics.
- `invertSelection` builds a new `Set` rather than mutating in-place, avoiding iterator invalidation when iterating `allItemIds` while modifying `selectedIds`.
- All mutation methods fire `onChange` only when the selection actually changes, preventing unnecessary re-renders.

### The Math Connection

Selection is a set operation: toggle = symmetric difference with `{id}`, select-all = union, invert = complement within `allIds`. The `Set<string>` data structure provides $O(1)$ add/delete/has — efficient for real-time interaction.

### The 'Why'

**Single-click clears all:** Without Shift, clicking an item is a "select only this" action — matching standard OS behavior (clicking a file in Explorer clears the previous multi-selection). This prevents accidental accumulation.

---

## Block 3: Group Operations & Cleanup

### The Logic

`setGroupOperationCallback(fn)` registers a handler for bulk actions on selected items. `executeGroupOperation(operation)` calls it with the current selection IDs. `destroy()` removes the overlay div from the container and nulls all references.

```typescript
setGroupOperationCallback(callback: GroupOperationCallback): void {
  this.onGroupOperation = callback;
}

executeGroupOperation(operation: string): void {
  if (this.onGroupOperation && this.selectedIds.size > 0) {
    this.onGroupOperation(operation, Array.from(this.selectedIds));
  }
}

destroy(): void {
  if (this.selectionOverlay && this.container) {
    this.container.removeChild(this.selectionOverlay);
  }
  this.selectionOverlay = null;
  this.container = null;
  this.selectedIds.clear();
  this.onChange = null;
  this.onGroupOperation = null;
}
```

_Code Annotations:_

- `executeGroupOperation` guards on `selectedIds.size > 0` — no-op when nothing is selected, avoiding pointless dispatches to the parent.
- `destroy` removes the overlay DOM node from the container (not just hides it), clears the set, and nulls all references and callbacks — full teardown for garbage collection.
- `operation` is a plain string, not an enum — the parent defines operations; the selector just routes them.

### The 'Why'

**String-based operation names:** `operation` is a plain string (e.g., `"delete"`, `"transform"`), not an enum. This allows the parent to define custom operations without modifying the MultiSelect class. The selector doesn't know what operations exist — it just routes them.

---

## Key Functions & Methods

| Method                                    | Description          |
| ----------------------------------------- | -------------------- |
| `startBoxSelect(x, y, shift?)`            | Begin drag selection |
| `updateBoxSelect(x, y)`                   | Resize selection box |
| `endBoxSelect(items, getPos)`             | Finalize selection   |
| `toggleItemSelection(id, shift?)`         | Toggle single item   |
| `selectAll(ids)` / `invertSelection(ids)` | Bulk selection       |
| `clearSelection()`                        | Deselect all         |
| `getSelectedIds()` / `getSelectedCount()` | Read selection state |
| `executeGroupOperation(op)`               | Trigger bulk action  |

## System Dependencies

- DOM API: `document.createElement`, `HTMLElement.getBoundingClientRect`
- `SelectableItem = Vector2D | Matrix2x2 | Vector3D | Matrix3x3`

## ⚠️ Edge Cases & Stability Concerns

- **Zero-area selection box:** If the user clicks without dragging, the box has `width = 0, height = 0`. No items are selected via box; the click falls through to `toggleItemSelection`.
- **Missing `id` field:** `SelectableItem` types include optional `id` fields. If an item's `id` is `undefined`, `selectedIds.add(undefined)` converts to the string `"undefined"` — a silent bug.
- **Container rect changes:** `getBoundingClientRect()` is called on each mouse event. If the container resizes mid-drag (window resize), the box coordinates shift relative to the items, producing incorrect selection.
