/**
 * MultiSelect - Box Selection and Group Operations
 *
 * Provides multi-selection functionality for vectors and matrices:
 * - Box/drag selection for multiple items
 * - Shift-click for additive selection
 * - Group operations (move, delete, transform)
 * - Visual feedback for selection state
 */

import type { Vec2, Vec3 } from '../../lib/math/types';
import type { Vector2D, Matrix2x2, Vector3D, Matrix3x3 } from '../../types/index';

export type SelectableItem = Vector2D | Matrix2x2 | Vector3D | Matrix3x3;

export interface SelectionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MultiSelectConfig {
  showSelectionBox: boolean;
  showSelectionOutline: boolean;
  selectionColor: string;
  selectionOutlineColor: string;
  selectionOutlineWidth: number;
  enableShiftClick: boolean;
  enableBoxSelect: boolean;
}

export type SelectionChangeCallback = (selectedIds: string[]) => void;
export type GroupOperationCallback = (operation: string, selectedIds: string[]) => void;

/**
 * MultiSelect class for managing multi-selection of vectors and matrices.
 */
export class MultiSelect {
  private selectedIds: Set<string>;
  private selectionBox: SelectionBox | null;
  private isDragging: boolean;
  private dragStartX: number;
  private dragStartY: number;
  private config: Required<MultiSelectConfig>;
  private onChange: SelectionChangeCallback | null;
  private onGroupOperation: GroupOperationCallback | null;
  private container: HTMLElement | null;
  private selectionOverlay: HTMLDivElement | null;

  constructor(
    container: HTMLElement | null,
    config?: Partial<MultiSelectConfig>,
    onChange?: SelectionChangeCallback
  ) {
    this.selectedIds = new Set();
    this.selectionBox = null;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.onChange = onChange ?? null;
    this.onGroupOperation = null;
    this.container = container;
    this.selectionOverlay = null;

    this.config = {
      showSelectionBox: config?.showSelectionBox ?? true,
      showSelectionOutline: config?.showSelectionOutline ?? true,
      selectionColor: config?.selectionColor ?? 'rgba(59, 130, 246, 0.3)',
      selectionOutlineColor: config?.selectionOutlineColor ?? '#3b82f6',
      selectionOutlineWidth: config?.selectionOutlineWidth ?? 2,
      enableShiftClick: config?.enableShiftClick ?? true,
      enableBoxSelect: config?.enableBoxSelect ?? true,
    };

    this.initSelectionOverlay();
  }

  /**
   * Initialize the selection overlay element.
   */
  private initSelectionOverlay(): void {
    if (!this.container || !this.config.enableBoxSelect) return;

    this.selectionOverlay = document.createElement('div');
    this.selectionOverlay.style.position = 'absolute';
    this.selectionOverlay.style.pointerEvents = 'none';
    this.selectionOverlay.style.zIndex = '1000';
    this.selectionOverlay.style.display = 'none';
    this.selectionOverlay.style.border = `${this.config.selectionOutlineWidth}px solid ${this.config.selectionOutlineColor}`;
    this.selectionOverlay.style.backgroundColor = this.config.selectionColor;
    this.selectionOverlay.style.borderRadius = '2px';

    this.container.appendChild(this.selectionOverlay);
  }

  /**
   * Start box selection on mouse down.
   */
  startBoxSelect(clientX: number, clientY: number, isShiftKey: boolean = false): void {
    if (!this.config.enableBoxSelect || !this.selectionOverlay) return;

    const rect = this.container?.getBoundingClientRect();
    if (!rect) return;

    this.dragStartX = clientX - rect.left;
    this.dragStartY = clientY - rect.top;
    this.isDragging = true;
    this.selectionBox = {
      x: this.dragStartX,
      y: this.dragStartY,
      width: 0,
      height: 0,
    };

    this.selectionOverlay.style.display = 'block';
    this.selectionOverlay.style.left = `${this.dragStartX}px`;
    this.selectionOverlay.style.top = `${this.dragStartY}px`;
    this.selectionOverlay.style.width = '0px';
    this.selectionOverlay.style.height = '0px';

    // If shift key, clear previous selection
    if (!isShiftKey && this.config.enableShiftClick) {
      this.clearSelection();
    }
  }

  /**
   * Update box selection on mouse move.
   */
  updateBoxSelect(clientX: number, clientY: number): void {
    if (!this.isDragging || !this.selectionBox || !this.selectionOverlay) return;

    const rect = this.container?.getBoundingClientRect();
    if (!rect) return;

    const currentX = clientX - rect.left;
    const currentY = clientY - rect.top;

    // Calculate box dimensions
    const minX = Math.min(this.dragStartX, currentX);
    const minY = Math.min(this.dragStartY, currentY);
    const maxX = Math.max(this.dragStartX, currentX);
    const maxY = Math.max(this.dragStartY, currentY);

    this.selectionBox = {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };

    // Update overlay
    this.selectionOverlay.style.left = `${this.selectionBox.x}px`;
    this.selectionOverlay.style.top = `${this.selectionBox.y}px`;
    this.selectionOverlay.style.width = `${this.selectionBox.width}px`;
    this.selectionOverlay.style.height = `${this.selectionBox.height}px`;
  }

  /**
   * End box selection on mouse up.
   */
  endBoxSelect(
    items: SelectableItem[],
    getItemPosition: (item: SelectableItem) => { x: number; y: number }
  ): string[] {
    if (!this.isDragging || !this.selectionBox) {
      this.isDragging = false;
      if (this.selectionOverlay) {
        this.selectionOverlay.style.display = 'none';
      }
      return [];
    }

    this.isDragging = false;
    if (this.selectionOverlay) {
      this.selectionOverlay.style.display = 'none';
    }

    // Find items within selection box
    const newlySelected: string[] = [];
    const box = this.selectionBox;

    items.forEach((item) => {
      const pos = getItemPosition(item);
      if (
        pos.x >= box.x &&
        pos.x <= box.x + box.width &&
        pos.y >= box.y &&
        pos.y <= box.y + box.height
      ) {
        if (!this.selectedIds.has(item.id)) {
          newlySelected.push(item.id);
          this.selectedIds.add(item.id);
        }
      }
    });

    this.selectionBox = null;

    // Trigger callback
    if (this.onChange && newlySelected.length > 0) {
      this.onChange(Array.from(this.selectedIds));
    }

    return newlySelected;
  }

  /**
   * Toggle item selection with shift-click.
   */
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
      // Single click - if already selected, just return; if not, clear and select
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

  /**
   * Select a single item.
   */
  selectItem(itemId: string): void {
    this.selectedIds.add(itemId);
    if (this.onChange) {
      this.onChange(Array.from(this.selectedIds));
    }
  }

  /**
   * Deselect a single item.
   */
  deselectItem(itemId: string): void {
    if (this.selectedIds.has(itemId)) {
      this.selectedIds.delete(itemId);
      if (this.onChange) {
        this.onChange(Array.from(this.selectedIds));
      }
    }
  }

  /**
   * Clear all selections.
   */
  clearSelection(): void {
    if (this.selectedIds.size > 0) {
      this.selectedIds.clear();
      if (this.onChange) {
        this.onChange([]);
      }
    }
  }

  /**
   * Get all selected item IDs.
   */
  getSelectedIds(): string[] {
    return Array.from(this.selectedIds);
  }

  /**
   * Check if an item is selected.
   */
  isSelected(itemId: string): boolean {
    return this.selectedIds.has(itemId);
  }

  /**
   * Get count of selected items.
   */
  getSelectedCount(): number {
    return this.selectedIds.size;
  }

  /**
   * Select all items from a list.
   */
  selectAll(itemIds: string[]): void {
    itemIds.forEach((id) => this.selectedIds.add(id));
    if (this.onChange && itemIds.length > 0) {
      this.onChange(Array.from(this.selectedIds));
    }
  }

  /**
   * Invert current selection.
   */
  invertSelection(allItemIds: string[]): void {
    const newSelection = new Set<string>();
    allItemIds.forEach((id) => {
      if (!this.selectedIds.has(id)) {
        newSelection.add(id);
      }
    });
    this.selectedIds = newSelection;
    if (this.onChange) {
      this.onChange(Array.from(this.selectedIds));
    }
  }

  /**
   * Set group operation callback.
   */
  setGroupOperationCallback(callback: GroupOperationCallback): void {
    this.onGroupOperation = callback;
  }

  /**
   * Execute group operation on selected items.
   */
  executeGroupOperation(operation: string): void {
    if (this.onGroupOperation && this.selectedIds.size > 0) {
      this.onGroupOperation(operation, Array.from(this.selectedIds));
    }
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<MultiSelectConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<MultiSelectConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set change callback.
   */
  setOnChange(callback: SelectionChangeCallback | null): void {
    this.onChange = callback;
  }

  /**
   * Destroy the selection overlay.
   */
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
}

/**
 * Create MultiSelect instance.
 */
export function createMultiSelect(
  container: HTMLElement | null,
  config?: Partial<MultiSelectConfig>,
  onChange?: SelectionChangeCallback
): MultiSelect {
  return new MultiSelect(container, config, onChange);
}
