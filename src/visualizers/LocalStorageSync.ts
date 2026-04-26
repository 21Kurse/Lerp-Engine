/**
 * LocalStorageSync - Auto-save Workspace State
 *
 * Provides automatic localStorage persistence for workspace state:
 * - Auto-save on state changes
 * - Restore state on page reload
 * - Versioning and migration support
 * - Clear/reset functionality
 * - Debounced saves to prevent excessive writes
 */

export interface WorkspaceState {
  vectors: Array<{ id: string; x: number; y: number; color?: string }>;
  matrices: Array<{
    id: string;
    m00: number;
    m01: number;
    m02: number;
    m10: number;
    m11: number;
    m12: number;
    m20: number;
    m21: number;
    m22: number;
    color?: string;
  }>;
  transformations: Array<{
    id: string;
    type: string;
    params: Record<string, number>;
  }>;
  settings: {
    showGrid: boolean;
    showAxes: boolean;
    showVectors: boolean;
    showMatrices: boolean;
    gridColor: string;
    axesColor: string;
  };
  viewState: {
    zoom: number;
    panX: number;
    panY: number;
  };
}

export interface StoredState {
  version: number;
  timestamp: number;
  state: WorkspaceState;
}

export interface LocalStorageSyncConfig {
  storageKey: string;
  version: number;
  autoSave: boolean;
  debounceMs: number;
  onStateChange?: (state: WorkspaceState) => void;
  onRestore?: (state: WorkspaceState) => void;
  onError?: (error: Error) => void;
}

export type MigrationFn = (
  oldState: Partial<WorkspaceState>,
  oldVersion: number
) => Partial<WorkspaceState>;

/**
 * LocalStorageSync class for persisting workspace state.
 */
export class LocalStorageSync {
  private config: Required<
    Omit<LocalStorageSyncConfig, 'onStateChange' | 'onRestore' | 'onError'>
  > &
    Pick<
      LocalStorageSyncConfig,
      'onStateChange' | 'onRestore' | 'onError'
    >;
  private currentState: WorkspaceState | null;
  private saveTimerId: ReturnType<typeof setTimeout> | null;
  private migrations: Map<number, MigrationFn>;

  constructor(config?: Partial<LocalStorageSyncConfig>) {
    this.config = {
      storageKey: config?.storageKey ?? 'demon-lakha-workspace',
      version: config?.version ?? 1,
      autoSave: config?.autoSave ?? true,
      debounceMs: config?.debounceMs ?? 500,
      onStateChange: config?.onStateChange,
      onRestore: config?.onRestore,
      onError: config?.onError,
    };

    this.currentState = null;
    this.saveTimerId = null;
    this.migrations = new Map();

    this.registerDefaultMigrations();
  }

  /**
   * Register default migrations for state version changes.
   */
  private registerDefaultMigrations(): void {
    // Migration from version 0 (no version) to version 1
    this.registerMigration(0, (oldState) => {
      return {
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
        ...oldState,
      };
    });
  }

  /**
   * Register a migration function for a specific version.
   */
  registerMigration(fromVersion: number, migration: MigrationFn): void {
    this.migrations.set(fromVersion, migration);
  }

  /**
   * Get the current state.
   */
  getState(): WorkspaceState | null {
    return this.currentState;
  }

  /**
   * Save state to localStorage.
   */
  saveState(state: WorkspaceState): void {
    if (!this.config.autoSave) {
      this.currentState = state;
      this.config.onStateChange?.(state);
      return;
    }

    // Debounce the save operation
    if (this.saveTimerId) {
      clearTimeout(this.saveTimerId);
    }

    this.saveTimerId = setTimeout(() => {
      try {
        const stored: StoredState = {
          version: this.config.version,
          timestamp: Date.now(),
          state,
        };

        localStorage.setItem(this.config.storageKey, JSON.stringify(stored));
        this.currentState = state;
        this.config.onStateChange?.(state);
      } catch (error) {
        const err =
          error instanceof Error
            ? error
            : new Error('Failed to save state to localStorage');
        this.config.onError?.(err);
      }
    }, this.config.debounceMs);
  }

  /**
   * Restore state from localStorage.
   */
  restoreState(): WorkspaceState | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (!stored) {
        return null;
      }

      const parsed: StoredState = JSON.parse(stored);
      let state: Partial<WorkspaceState> = parsed.state;

      // Apply migrations if version mismatch
      if (parsed.version < this.config.version) {
        state = this.migrateState(state, parsed.version);
      }

      this.currentState = state as WorkspaceState;
      this.config.onRestore?.(this.currentState);

      return this.currentState;
    } catch (error) {
      const err =
        error instanceof Error
          ? error
          : new Error('Failed to restore state from localStorage');
      this.config.onError?.(err);
      return null;
    }
  }

  /**
   * Migrate state from an old version to the current version.
   */
  private migrateState(
    state: Partial<WorkspaceState>,
    fromVersion: number
  ): Partial<WorkspaceState> {
    let currentState = state;
    let currentVersion = fromVersion;

    while (currentVersion < this.config.version) {
      const migration = this.migrations.get(currentVersion);
      if (migration) {
        try {
          currentState = migration(currentState, currentVersion);
          currentVersion++;
        } catch (error) {
          const err =
            error instanceof Error
              ? error
              : new Error(`Migration from ${fromVersion} failed`);
          this.config.onError?.(err);
          break;
        }
      } else {
        // No migration available for this version
        break;
      }
    }

    return currentState;
  }

  /**
   * Clear saved state from localStorage.
   */
  clearState(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      localStorage.removeItem(this.config.storageKey);
      this.currentState = null;
    } catch (error) {
      const err =
        error instanceof Error
          ? error
          : new Error('Failed to clear state from localStorage');
      this.config.onError?.(err);
    }
  }

  /**
   * Check if state exists in localStorage.
   */
  hasState(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }

    try {
      return localStorage.getItem(this.config.storageKey) !== null;
    } catch {
      return false;
    }
  }

  /**
   * Get the timestamp of the last saved state.
   */
  getLastSavedTime(): number | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (!stored) {
        return null;
      }

      const parsed: StoredState = JSON.parse(stored);
      return parsed.timestamp ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Get storage size in bytes.
   */
  getStorageSize(): number {
    if (typeof window === 'undefined' || !window.localStorage) {
      return 0;
    }

    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (!stored) {
        return 0;
      }
      return new Blob([stored]).size;
    } catch {
      return 0;
    }
  }

  /**
   * Force save immediately (bypass debounce).
   */
  forceSave(state: WorkspaceState): void {
    if (this.saveTimerId) {
      clearTimeout(this.saveTimerId);
      this.saveTimerId = null;
    }

    try {
      const stored: StoredState = {
        version: this.config.version,
        timestamp: Date.now(),
        state,
      };

      localStorage.setItem(this.config.storageKey, JSON.stringify(stored));
      this.currentState = state;
      this.config.onStateChange?.(state);
    } catch (error) {
      const err =
        error instanceof Error
          ? error
          : new Error('Failed to force save state');
      this.config.onError?.(err);
    }
  }

  /**
   * Set the change callback.
   */
  setOnChange(callback: NonNullable<LocalStorageSyncConfig['onStateChange']>): void {
    this.config.onStateChange = callback;
  }

  /**
   * Set the restore callback.
   */
  setOnRestore(callback: NonNullable<LocalStorageSyncConfig['onRestore']>): void {
    this.config.onRestore = callback;
  }

  /**
   * Set the error callback.
   */
  setOnError(callback: NonNullable<LocalStorageSyncConfig['onError']>): void {
    this.config.onError = callback;
  }

  /**
   * Get configuration.
   */
  getConfig(): LocalStorageSyncConfig {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<LocalStorageSyncConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Destroy and cleanup.
   */
  destroy(): void {
    if (this.saveTimerId) {
      clearTimeout(this.saveTimerId);
      this.saveTimerId = null;
    }
    this.currentState = null;
    this.migrations.clear();
  }
}

/**
 * Create LocalStorageSync instance.
 */
export function createLocalStorageSync(
  config?: Partial<LocalStorageSyncConfig>
): LocalStorageSync {
  return new LocalStorageSync(config);
}
