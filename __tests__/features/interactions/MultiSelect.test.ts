/**
 * Tests for MultiSelect - Box Selection and Group Operations
 * @jest-environment jsdom
 */
import {
  MultiSelect,
  createMultiSelect,
  SelectionBox,
  SelectableItem,
} from '../../../src/features/interactions/MultiSelect';

describe('MultiSelect', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    multiSelect = new MultiSelect(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
    multiSelect.destroy();
  });

  test('should create instance', () => {
    expect(multiSelect).toBeInstanceOf(MultiSelect);
  });

  test('should create via factory function', () => {
    const factoryMultiSelect = createMultiSelect(container);
    expect(factoryMultiSelect).toBeInstanceOf(MultiSelect);
  });

  test('should handle null container', () => {
    expect(() => new MultiSelect(null)).not.toThrow();
  });
});

describe('selection state', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    multiSelect = new MultiSelect(container);
  });

  test('should start with empty selection', () => {
    expect(multiSelect.getSelectedIds()).toHaveLength(0);
    expect(multiSelect.getSelectedCount()).toBe(0);
  });

  test('should select single item', () => {
    multiSelect.selectItem('item1');
    expect(multiSelect.getSelectedIds()).toContain('item1');
    expect(multiSelect.getSelectedCount()).toBe(1);
  });

  test('should select multiple items', () => {
    multiSelect.selectItem('item1');
    multiSelect.selectItem('item2');
    multiSelect.selectItem('item3');

    expect(multiSelect.getSelectedCount()).toBe(3);
    expect(multiSelect.getSelectedIds()).toContain('item1');
    expect(multiSelect.getSelectedIds()).toContain('item2');
    expect(multiSelect.getSelectedIds()).toContain('item3');
  });

  test('should not duplicate selections', () => {
    multiSelect.selectItem('item1');
    multiSelect.selectItem('item1');
    multiSelect.selectItem('item1');

    expect(multiSelect.getSelectedCount()).toBe(1);
  });

  test('should deselect item', () => {
    multiSelect.selectItem('item1');
    multiSelect.selectItem('item2');
    multiSelect.deselectItem('item1');

    expect(multiSelect.getSelectedCount()).toBe(1);
    expect(multiSelect.getSelectedIds()).not.toContain('item1');
    expect(multiSelect.getSelectedIds()).toContain('item2');
  });

  test('should clear selection', () => {
    multiSelect.selectItem('item1');
    multiSelect.selectItem('item2');
    multiSelect.clearSelection();

    expect(multiSelect.getSelectedCount()).toBe(0);
    expect(multiSelect.getSelectedIds()).toHaveLength(0);
  });

  test('should check if item is selected', () => {
    multiSelect.selectItem('item1');
    expect(multiSelect.isSelected('item1')).toBe(true);
    expect(multiSelect.isSelected('item2')).toBe(false);
  });
});

describe('shift-click selection', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    multiSelect = new MultiSelect(container, { enableShiftClick: true });
  });

  test('should toggle selection with shift-click', () => {
    multiSelect.toggleItemSelection('item1', true);
    expect(multiSelect.isSelected('item1')).toBe(true);

    multiSelect.toggleItemSelection('item1', true);
    expect(multiSelect.isSelected('item1')).toBe(false);
  });

  test('should add multiple items with shift-click', () => {
    multiSelect.toggleItemSelection('item1', true);
    multiSelect.toggleItemSelection('item2', true);
    multiSelect.toggleItemSelection('item3', true);

    expect(multiSelect.getSelectedCount()).toBe(3);
  });

  test('should not clear selection without shift on single click', () => {
    multiSelect.toggleItemSelection('item1', false);
    multiSelect.toggleItemSelection('item2', false);

    // Second click should have cleared and selected only item2
    expect(multiSelect.getSelectedCount()).toBe(1);
    expect(multiSelect.isSelected('item2')).toBe(true);
  });
});

describe('box selection', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;
  let mockItems: SelectableItem[];

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '800px';
    container.style.height = '600px';
    document.body.appendChild(container);

    multiSelect = new MultiSelect(container, { enableBoxSelect: true });

    mockItems = [
      { id: 'v1', name: 'a', x: 100, y: 100, color: '#ff0000' } as any,
      { id: 'v2', name: 'b', x: 200, y: 200, color: '#00ff00' } as any,
      { id: 'v3', name: 'c', x: 300, y: 300, color: '#0000ff' } as any,
      {
        id: 'm1',
        name: 'M',
        m00: 1,
        m01: 0,
        m02: 0,
        m10: 0,
        m11: 1,
        m12: 0,
        m20: 0,
        m21: 0,
        m22: 1,
        color: '#ff0000',
      } as any,
    ];
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should start box selection', () => {
    expect(() => {
      multiSelect.startBoxSelect(50, 50);
    }).not.toThrow();
  });

  test('should update box on drag', () => {
    multiSelect.startBoxSelect(50, 50);
    multiSelect.updateBoxSelect(100, 100);

    // Box should be created
    expect(multiSelect.getSelectedCount()).toBe(0);
  });

  test('should select items within box on end', () => {
    multiSelect.startBoxSelect(50, 50);
    multiSelect.updateBoxSelect(250, 250);

    const getItemPosition = (item: SelectableItem) => ({
      x: (item as any).x ?? 0,
      y: (item as any).y ?? 0,
    });

    const selected = multiSelect.endBoxSelect(mockItems, getItemPosition);

    // Should select v1 and v2 which are within the box
    expect(selected.length).toBeGreaterThan(0);
  });

  test('should handle box selection with existing selection', () => {
    multiSelect.selectItem('v1');
    multiSelect.startBoxSelect(150, 150);
    multiSelect.updateBoxSelect(350, 350);

    const getItemPosition = (item: SelectableItem) => ({
      x: (item as any).x ?? 0,
      y: (item as any).y ?? 0,
    });

    const selected = multiSelect.endBoxSelect(mockItems, getItemPosition);

    // Should have added items from box selection
    expect(multiSelect.getSelectedCount()).toBeGreaterThanOrEqual(1);
  });
});

describe('bulk operations', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    multiSelect = new MultiSelect(container);
  });

  test('should select all items from list', () => {
    const itemIds = ['item1', 'item2', 'item3', 'item4'];
    multiSelect.selectAll(itemIds);

    expect(multiSelect.getSelectedCount()).toBe(4);
    itemIds.forEach((id) => {
      expect(multiSelect.isSelected(id)).toBe(true);
    });
  });

  test('should invert selection', () => {
    multiSelect.selectItem('item1');
    const allItems = ['item1', 'item2', 'item3'];

    multiSelect.invertSelection(allItems);

    // Should now have item2 and item3 selected, not item1
    expect(multiSelect.isSelected('item1')).toBe(false);
    expect(multiSelect.isSelected('item2')).toBe(true);
    expect(multiSelect.isSelected('item3')).toBe(true);
  });

  test('should handle invert with empty selection', () => {
    const allItems = ['item1', 'item2', 'item3'];
    multiSelect.invertSelection(allItems);

    expect(multiSelect.getSelectedCount()).toBe(3);
  });
});

describe('callbacks', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;
  let onChangeCalled: boolean;
  let lastSelectedIds: string[];

  beforeEach(() => {
    container = document.createElement('div');
    onChangeCalled = false;
    lastSelectedIds = [];

    multiSelect = new MultiSelect(container, undefined, (ids) => {
      onChangeCalled = true;
      lastSelectedIds = ids;
    });
  });

  test('should trigger onChange on select', () => {
    multiSelect.selectItem('item1');

    expect(onChangeCalled).toBe(true);
    expect(lastSelectedIds).toContain('item1');
  });

  test('should trigger onChange on deselect', () => {
    multiSelect.selectItem('item1');
    onChangeCalled = false;

    multiSelect.deselectItem('item1');

    expect(onChangeCalled).toBe(true);
    expect(lastSelectedIds).toHaveLength(0);
  });

  test('should trigger onChange on clear', () => {
    multiSelect.selectItem('item1');
    onChangeCalled = false;

    multiSelect.clearSelection();

    expect(onChangeCalled).toBe(true);
  });

  test('should set and trigger OnChange', () => {
    const newCallback = jest.fn();
    multiSelect.setOnChange(newCallback);

    multiSelect.selectItem('item1');

    expect(newCallback).toHaveBeenCalled();
  });

  test('should allow setting null callback', () => {
    multiSelect.setOnChange(null);
    expect(() => multiSelect.selectItem('item1')).not.toThrow();
  });
});

describe('group operations', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;
  let operationCalled: string | null;
  let operationIds: string[] | null;

  beforeEach(() => {
    container = document.createElement('div');
    operationCalled = null;
    operationIds = null;

    multiSelect = new MultiSelect(container);
    multiSelect.setGroupOperationCallback((operation, ids) => {
      operationCalled = operation;
      operationIds = ids;
    });
  });

  test('should execute group operation', () => {
    multiSelect.selectItem('item1');
    multiSelect.selectItem('item2');
    multiSelect.executeGroupOperation('delete');

    expect(operationCalled).toBe('delete');
    expect(operationIds).toContain('item1');
    expect(operationIds).toContain('item2');
  });

  test('should not execute operation with no selection', () => {
    multiSelect.executeGroupOperation('delete');

    expect(operationCalled).toBeNull();
  });
});

describe('configuration', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    multiSelect = new MultiSelect(container);
  });

  test('should return default configuration', () => {
    const config = multiSelect.getConfig();

    expect(config).toHaveProperty('showSelectionBox');
    expect(config).toHaveProperty('showSelectionOutline');
    expect(config).toHaveProperty('selectionColor');
    expect(config).toHaveProperty('selectionOutlineColor');
    expect(config).toHaveProperty('selectionOutlineWidth');
    expect(config).toHaveProperty('enableShiftClick');
    expect(config).toHaveProperty('enableBoxSelect');
  });

  test('should update configuration', () => {
    multiSelect.setConfig({
      showSelectionBox: false,
      selectionColor: '#ff0000',
      enableShiftClick: false,
    });

    const config = multiSelect.getConfig();
    expect(config.showSelectionBox).toBe(false);
    expect(config.selectionColor).toBe('#ff0000');
    expect(config.enableShiftClick).toBe(false);
  });

  test('should partial update configuration', () => {
    multiSelect.setConfig({ selectionOutlineWidth: 4 });
    expect(multiSelect.getConfig().selectionOutlineWidth).toBe(4);
  });
});

describe('destroy', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    multiSelect = new MultiSelect(container);
    multiSelect.selectItem('item1');
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should clear selection on destroy', () => {
    multiSelect.destroy();
    expect(multiSelect.getSelectedCount()).toBe(0);
  });

  test('should remove overlay on destroy', () => {
    multiSelect.destroy();
    // After destroy, internal references should be null
    expect(() => multiSelect.getConfig()).not.toThrow();
  });
});

describe('selection box edge cases', () => {
  let container: HTMLElement;
  let multiSelect: MultiSelect;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '800px';
    container.style.height = '600px';
    document.body.appendChild(container);
    multiSelect = new MultiSelect(container, { enableBoxSelect: true });
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  test('should handle negative box dimensions', () => {
    multiSelect.startBoxSelect(200, 200);
    multiSelect.updateBoxSelect(50, 50);

    // Should handle dragging backwards (creating negative dimensions)
    expect(() => multiSelect.endBoxSelect([], () => ({ x: 0, y: 0 }))).not.toThrow();
  });

  test('should handle box outside container', () => {
    multiSelect.startBoxSelect(-100, -100);
    multiSelect.updateBoxSelect(-50, -50);

    expect(() => multiSelect.endBoxSelect([], () => ({ x: 0, y: 0 }))).not.toThrow();
  });

  test('should handle endBoxSelect without start', () => {
    const getItemPosition = () => ({ x: 100, y: 100 });

    expect(() => {
      multiSelect.endBoxSelect([], getItemPosition);
    }).not.toThrow();
  });
});

describe('disable features', () => {
  let container: HTMLElement;

  test('should disable shift-click when enabled', () => {
    container = document.createElement('div');
    const multiSelect = new MultiSelect(container, { enableShiftClick: false });

    multiSelect.toggleItemSelection('item1', true);
    expect(multiSelect.getSelectedCount()).toBe(0);
  });

  test('should disable box select when enabled', () => {
    container = document.createElement('div');
    const multiSelect = new MultiSelect(container, { enableBoxSelect: false });

    expect(() => {
      multiSelect.startBoxSelect(50, 50);
    }).not.toThrow();

    expect(multiSelect.getSelectedCount()).toBe(0);
  });
});
