---
aliases:
  - LocalStorageSync.ts
tags:
  - blueprint
  - feature
  - persistence
  - storage
  - local-storage
  - auto-save
  - migration
type: file
related:
  - '[[ShareUrl.ts]]'
tests: []
tested_by: []
---

# 💾 LocalStorage Sync — Auto-Save & Versioned Persistence

**Path:** `src/features/persistence/LocalStorageSync.ts`
**Role:** Provides debounced auto-save of application state to `localStorage`, with schema version migration, force-save, and storage quota monitoring.

---

## Block 1: Auto-Save with Debouncing

### The Logic

`createLocalStorageSync()` returns a `LocalStorageSync` instance with `Required<LocalStorageConfig>`. `autoSave(state)` resets a debounced timer (default 500ms). When the timer fires, `save(state)` serializes via `JSON.stringify`, prepends a version header `{ version: SCHEMA_VERSION, timestamp, data }`, and writes to `localStorage.setItem(key, json)`. `load()` reads and parses, then runs migration if `version < SCHEMA_VERSION`.

```typescript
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
        error instanceof Error ? error : new Error('Failed to save state to localStorage');
      this.config.onError?.(err);
    }
  }, this.config.debounceMs);
}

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
    const err = error instanceof Error ? error : new Error('Failed to force save state');
    this.config.onError?.(err);
  }
}
```

_Code Annotations:_

- `saveState` clears any pending timer before setting a new one, so rapid successive calls (e.g., during drag) coalesce into a single write after the debounce window.
- When `autoSave` is disabled, `saveState` still updates `currentState` and fires `onStateChange`, but skips `localStorage.setItem` entirely.
- `forceSave` cancels the pending debounce timer and writes synchronously — critical for `beforeunload` where async operations are not guaranteed to complete.
- Both methods wrap `localStorage.setItem` in try/catch to handle `QuotaExceededError` gracefully, routing errors to the optional `onError` callback.

### The Architecture Connection

Debounced auto-save prevents excessive `localStorage.setItem` calls during rapid state changes (e.g., dragging a vector). The 500ms window batches multiple mutations into a single write, balancing responsiveness with performance.

### The 'Why'

**Version header wrapper:** Wrapping state in `{ version, timestamp, data }` separates schema metadata from payload. This allows migration logic to transform old schemas without contaminating the current state shape.

---

## Block 2: Schema Version Migration

### The Logic

`migrate(raw, fromVersion)` applies a chain of migration functions ordered by version number. Each migration transforms the state from version $n$ to $n+1$. The migration map is a `Record<number, (data) => data>` where keys are source versions. After all migrations, the result is tagged with `SCHEMA_VERSION`.

```typescript
restoreState(): WorkspaceState | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }

  try {
    const stored = localStorage.getItem(this.config.storageKey);
    if (!stored) { return null; }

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
      error instanceof Error ? error : new Error('Failed to restore state from localStorage');
    this.config.onError?.(err);
    return null;
  }
}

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
          error instanceof Error ? error : new Error(`Migration from ${fromVersion} failed`);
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
```

_Code Annotations:_

- `restoreState` first checks for SSR safety (`typeof window === 'undefined'`), then reads/parses the stored JSON, and triggers migration when `parsed.version < this.config.version`.
- `migrateState` walks the migration chain incrementally: it looks up a migration for `currentVersion`, applies it, and increments. A missing migration or a thrown error breaks the chain — the state is returned as-is from the last successful step.
- The `while` loop ensures every intermediate version is applied in order (V0→V1→V2→...), not a direct jump.

### The Math Connection

Schema migration is a composition of functions: $f_n \circ f_{n-1} \circ \cdots \circ f_1(\text{data})$. Each $f_i$ is a backward-compatible transformation. The composition ensures data written at version 1 can be loaded at version $n$ by applying all intermediate migrations sequentially.

### The 'Why'

**Sequential migration chain:** Rather than keeping $n$ direct-migration paths (V1→V5, V2→V5, etc.), the chain reuses intermediate migrations. Adding a new version requires only one migration function (V4→V5), not $n$ new paths.

---

## Block 3: Storage Quota & Force Save

### The Logic

`getStorageSize()` estimates usage by iterating all keys under the configured `keyPrefix` and summing `JSON.stringify(value).length`. `forceSave(state)` bypasses debouncing and writes immediately — used before `window.unload` or critical user actions. `clear()` removes all keys matching the prefix.

```typescript
clearState(): void {
  if (typeof window === 'undefined' || !window.localStorage) { return; }
  try {
    localStorage.removeItem(this.config.storageKey);
    this.currentState = null;
  } catch (error) {
    const err =
      error instanceof Error ? error : new Error('Failed to clear state from localStorage');
    this.config.onError?.(err);
  }
}

hasState(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) { return false; }
  try {
    return localStorage.getItem(this.config.storageKey) !== null;
  } catch {
    return false;
  }
}

getLastSavedTime(): number | null {
  if (typeof window === 'undefined' || !window.localStorage) { return null; }
  try {
    const stored = localStorage.getItem(this.config.storageKey);
    if (!stored) { return null; }
    const parsed: StoredState = JSON.parse(stored);
    return parsed.timestamp ?? null;
  } catch {
    return null;
  }
}

destroy(): void {
  if (this.saveTimerId) {
    clearTimeout(this.saveTimerId);
    this.saveTimerId = null;
  }
  this.currentState = null;
  this.migrations.clear();
}
```

_Code Annotations:_

- `clearState` removes only the key matching `storageKey` (not all localStorage), and resets `currentState` to null.
- `hasState` simply checks for key existence — a lightweight way to test if any state has ever been persisted.
- `getLastSavedTime` retrieves the `timestamp` from the `StoredState` header without fully restoring the state, useful for UI displays like "Last saved 2 minutes ago".
- `destroy` is the full teardown: cancels any pending debounce timer and clears the migration map to release references.

### The 'Why'

**Force save before unload:** The `beforeunload` event doesn't allow async operations. `forceSave` writes synchronously to ensure state is persisted even if the debounced timer hasn't fired yet. Without this, closing the tab could lose up to 500ms of state changes.

---

## Key Functions & Methods

| Method                               | Description                         |
| ------------------------------------ | ----------------------------------- |
| `autoSave(state)`                    | Debounced save (resets timer)       |
| `forceSave(state)`                   | Immediate synchronous save          |
| `load()`                             | Load and migrate state from storage |
| `getStorageSize()`                   | Estimate bytes used in localStorage |
| `clear()`                            | Remove all stored data for prefix   |
| `getConfig()` / `setConfig(partial)` | Configuration access                |

## System Dependencies

- Browser `localStorage` API
- `JSON.stringify` / `JSON.parse`
- `window.addEventListener('beforeunload')`

## ⚠️ Edge Cases & Stability Concerns

- **localStorage quota exceeded:** `setItem` throws `QuotaExceededError` when ~5MB limit is reached; the `try/catch` in `save` logs the error but does not auto-clear old data.
- **Corrupted JSON:** `load()` catches `JSON.parse` errors and returns `null`, silently losing the state rather than crashing.
- **Migration break:** A migration function that throws aborts the chain — the state is returned as-is from the last successful migration, potentially in an inconsistent schema.
