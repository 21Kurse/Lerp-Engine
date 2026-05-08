/**
 * Tests for LocalStorageSync - Auto-save Workspace State
 * @jest-environment jsdom
 */
import {
  LocalStorageSync,
  createLocalStorageSync,
  WorkspaceState,
  StoredState,
} from '../../../src/features/persistence/LocalStorageSync';

describe('LocalStorageSync', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync();
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should create instance', () => {
    expect(sync).toBeInstanceOf(LocalStorageSync);
  });

  test('should create via factory function', () => {
    const factorySync = createLocalStorageSync();
    expect(factorySync).toBeInstanceOf(LocalStorageSync);
  });

  test('should handle custom storage key', () => {
    const customSync = new LocalStorageSync({ storageKey: 'custom-key' });
    expect(customSync.getConfig().storageKey).toBe('custom-key');
  });
});

describe('saveState', () => {
  let sync: LocalStorageSync;
  const storageKey = 'test-workspace';

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync({ storageKey, autoSave: true, debounceMs: 10 });
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should save state to localStorage', (done) => {
    const state: WorkspaceState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: {
        zoom: 1,
        panX: 0,
        panY: 0,
      },
    };

    sync.setOnChange(() => {
      const stored = localStorage.getItem(storageKey);
      expect(stored).toBeTruthy();
      const parsed: StoredState = JSON.parse(stored!);
      expect(parsed.state.vectors).toHaveLength(1);
      done();
    });

    sync.saveState(state);
  });

  test('should include version and timestamp', (done) => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.setOnChange(() => {
      const stored: StoredState = JSON.parse(localStorage.getItem(storageKey)!);
      expect(stored.version).toBe(1);
      expect(stored.timestamp).toBeGreaterThan(0);
      done();
    });

    sync.saveState(state);
  });

  test('should debounce saves', (done) => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.saveState(state);
    sync.saveState(state);
    sync.saveState(state);

    // Should only save once after debounce
    setTimeout(() => {
      const stored = localStorage.getItem(storageKey);
      expect(stored).toBeTruthy();
      done();
    }, 50);
  });

  test('should force save immediately', () => {
    const state: WorkspaceState = {
      vectors: [{ id: 'v1', x: 1, y: 2 }],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.forceSave(state);

    const stored = localStorage.getItem(storageKey);
    expect(stored).toBeTruthy();
    const parsed: StoredState = JSON.parse(stored!);
    expect(parsed.state.vectors).toHaveLength(1);
  });
});

describe('restoreState', () => {
  let sync: LocalStorageSync;
  const storageKey = 'test-workspace';

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync({ storageKey });
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should return null if no saved state', () => {
    const result = sync.restoreState();
    expect(result).toBeNull();
  });

  test('should restore state from localStorage', () => {
    const state: WorkspaceState = {
      vectors: [{ id: 'v1', x: 10, y: 20, color: '#ff0000' }],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1.5, panX: 100, panY: 200 },
    };

    localStorage.setItem(storageKey, JSON.stringify({ version: 1, timestamp: Date.now(), state }));

    const result = sync.restoreState();
    expect(result).toBeTruthy();
    expect(result?.vectors).toHaveLength(1);
    expect(result?.vectors[0].id).toBe('v1');
  });

  test('should trigger onRestore callback', () => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    localStorage.setItem(storageKey, JSON.stringify({ version: 1, timestamp: Date.now(), state }));

    const onRestore = jest.fn();
    sync.setOnRestore(onRestore);
    sync.restoreState();

    expect(onRestore).toHaveBeenCalled();
  });

  test('should return null for invalid JSON', () => {
    localStorage.setItem(storageKey, 'invalid-json');
    const result = sync.restoreState();
    expect(result).toBeNull();
  });
});

describe('clearState', () => {
  let sync: LocalStorageSync;
  const storageKey = 'test-workspace';

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync({ storageKey });
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should remove saved state', () => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.forceSave(state);
    expect(sync.hasState()).toBe(true);

    sync.clearState();
    expect(sync.hasState()).toBe(false);
  });

  test('should not throw if no state to clear', () => {
    expect(() => sync.clearState()).not.toThrow();
  });
});

describe('hasState', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync();
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should return false when no state', () => {
    expect(sync.hasState()).toBe(false);
  });

  test('should return true when state exists', () => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.forceSave(state);
    expect(sync.hasState()).toBe(true);
  });
});

describe('getLastSavedTime', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync();
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should return null when no state', () => {
    expect(sync.getLastSavedTime()).toBeNull();
  });

  test('should return timestamp', () => {
    const before = Date.now();
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.forceSave(state);
    const after = Date.now();

    const timestamp = sync.getLastSavedTime();
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
  });
});

describe('getStorageSize', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync();
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should return 0 when no state', () => {
    expect(sync.getStorageSize()).toBe(0);
  });

  test('should return size of saved state', () => {
    const state: WorkspaceState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.forceSave(state);
    expect(sync.getStorageSize()).toBeGreaterThan(0);
  });
});

describe('migrations', () => {
  let sync: LocalStorageSync;
  const storageKey = 'test-workspace';

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync({ storageKey, version: 2 });
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should migrate state from version 0 to 1', () => {
    // Save state as version 0
    const oldState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
      matrices: [],
      transformations: [],
    };

    localStorage.setItem(
      storageKey,
      JSON.stringify({ version: 0, timestamp: Date.now(), state: oldState })
    );

    // Restore should trigger migration
    const result = sync.restoreState();
    expect(result).toBeTruthy();
    // After migration, should have settings and viewState
    expect(result?.settings).toBeDefined();
    expect(result?.viewState).toBeDefined();
  });

  test('should register custom migration', () => {
    const migrationCalled = jest.fn();

    sync.registerMigration(1, (oldState) => {
      migrationCalled();
      return {
        ...oldState,
        vectors: [...(oldState.vectors || []), { id: 'migrated', x: 0, y: 0 }],
      };
    });

    const oldState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    localStorage.setItem(
      storageKey,
      JSON.stringify({ version: 1, timestamp: Date.now(), state: oldState })
    );

    sync.restoreState();
    expect(migrationCalled).toHaveBeenCalled();
  });
});

describe('configuration', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync();
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should return default configuration', () => {
    const config = sync.getConfig();
    expect(config.storageKey).toBe('demon-lakha-workspace');
    expect(config.version).toBe(1);
    expect(config.autoSave).toBe(true);
    expect(config.debounceMs).toBe(500);
  });

  test('should update configuration', () => {
    sync.setConfig({
      storageKey: 'custom-key',
      version: 2,
      debounceMs: 1000,
    });

    const config = sync.getConfig();
    expect(config.storageKey).toBe('custom-key');
    expect(config.version).toBe(2);
    expect(config.debounceMs).toBe(1000);
  });

  test('should disable autoSave', () => {
    sync.setConfig({ autoSave: false });

    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.saveState(state);

    // Should not save to localStorage when autoSave is false
    expect(localStorage.getItem('demon-lakha-workspace')).toBeNull();
    expect(sync.getState()).toBeTruthy();
  });
});

describe('callbacks', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync({ debounceMs: 10 });
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should trigger onChange on save', (done) => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.setOnChange((savedState) => {
      expect(savedState).toBe(state);
      done();
    });

    sync.saveState(state);
  });

  test('should allow setting null callbacks', () => {
    expect(() => {
      sync.setOnChange(() => {});
      sync.setOnChange(null as any);
    }).not.toThrow();
  });
});

describe('destroy', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync({ debounceMs: 1000 });
  });

  test('should cleanup timer on destroy', () => {
    const state: WorkspaceState = {
      vectors: [],
      matrices: [],
      transformations: [],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    sync.saveState(state);
    sync.destroy();

    // Should not throw after destroy
    expect(() => sync.getConfig()).not.toThrow();
  });
});

describe('state structure', () => {
  let sync: LocalStorageSync;

  beforeEach(() => {
    localStorage.clear();
    sync = new LocalStorageSync();
  });

  afterEach(() => {
    sync.destroy();
  });

  test('should preserve full state structure', () => {
    const state: WorkspaceState = {
      vectors: [{ id: 'v1', x: 10, y: 20, color: '#ff0000' }],
      matrices: [
        {
          id: 'm1',
          m00: 1,
          m01: 0,
          m02: 0,
          m10: 0,
          m11: 1,
          m12: 0,
          m20: 0,
          m21: 0,
          m22: 1,
          color: '#00ff00',
        },
      ],
      transformations: [{ id: 't1', type: 'rotate', params: { angle: Math.PI / 2 } }],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: { zoom: 2, panX: 100, panY: 200 },
    };

    sync.forceSave(state);
    const restored = sync.restoreState();

    expect(restored?.vectors).toHaveLength(1);
    expect(restored?.matrices).toHaveLength(1);
    expect(restored?.transformations).toHaveLength(1);
    expect(restored?.settings.showGrid).toBe(true);
    expect(restored?.viewState.zoom).toBe(2);
  });
});
