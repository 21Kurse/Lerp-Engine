---
aliases:
  - ShareUrl.ts
tags:
  - blueprint
  - feature
  - persistence
  - export
  - url
  - sharing
  - base64
  - state-encoding
type: file
related:
  - '[[LocalStorageSync.ts]]'
tests: []
tested_by: []
---

# 🔗 Share URL — State-Encoded Deep Links

**Path:** `src/features/persistence/ShareUrl.ts`
**Role:** Encodes application state into compact Base64 URLs for sharing, with hash-fragment or query-parameter modes, key abbreviation, and browser URL length validation.

---

## Block 1: State Serialization & key Compaction

### The Logic

`createShareUrl()` returns a `ShareUrl` instance. `encode(state)` serializes state to JSON, then applies key compaction via `compactKeys(obj)`: long property names like `"vectors"` → `"v"`, `"matrices"` → `"m"`, `"results"` → `"r"`, `"viewport"` → `"vp"`. The compacted JSON is then `btoa()`-encoded (Base64). `decode(urlString)` reverses: `atob()` → `expandKeys(obj)` → full state object.

```typescript
encodeState(state: ShareableState): string {
  const compact = this.config.minify ? this.compactState(state) : state;
  const json = JSON.stringify(compact);
  return this.safeBase64Encode(json);
}

decodeState(encoded: string): ShareableState | null {
  try {
    const json = this.safeBase64Decode(encoded);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    // If the parsed data contains compact keys, expand them
    if (this.config.minify && (parsed.v || parsed.m || parsed.t || parsed.s || parsed.view)) {
      return this.expandState(parsed);
    }
    return parsed as ShareableState;
  } catch {
    return null;
  }
}

private safeBase64Encode(str: string): string {
  if (typeof window !== 'undefined') {
    const utf8Bytes = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) =>
      String.fromCharCode(parseInt(p1, 16))
    );
    return btoa(utf8Bytes);
  }
  // Node.js fallback
  return Buffer.from(str, 'utf8').toString('base64');
}
```

_Code Annotations:_

- `encodeState` conditionally compacts via `compactState` when `minify` is enabled, then Base64-encodes the JSON string.
- `decodeState` detects compact keys (`v`, `m`, `t`, `s`, `view`) in the parsed object to decide whether to run `expandState` — this allows decoding both compact and non-compact URLs.
- `safeBase64Encode` handles Unicode by first `encodeURIComponent`-encoding the string, then converting percent-encoded hex pairs back to raw bytes before `btoa()` — this avoids `DOMException` on non-Latin1 characters.

### The Architecture Connection

Base64 URL encoding allows the entire application state to live in a URL, enabling shareable deep links. Key compaction reduces the serialized size significantly — `"vectors"` (7 chars) vs `"v"` (1 char) saves 75% per key across all objects in the array.

### The 'Why'

**Key compaction over compression:** Custom key shortening is simpler than adding a compression library (lz-string, pako) and works in all browsers without dependencies. The main size savings come from key names, not value repetition.

---

## Block 2: URL Construction Modes

### The Logic

`buildUrl(state, mode?)` supports two placement strategies:

- **Hash mode** (`'#'`): `https://app.com/#<base64>` — state in the fragment, never sent to server
- **Query mode** (`'?'`): `https://app.com/?state=<base64>` — state in query string, cacheable by CDNs

`mode` defaults to `'hash'`. The base URL is `window.location.origin + window.location.pathname`.

```typescript
generateUrl(state: ShareableState): EncodedUrl {
  const encoded = this.encodeState(state);
  let url: string;

  if (this.config.useHash) {
    url = `${this.config.baseUrl}#${this.config.paramKey}=${encoded}`;
  } else {
    const separator = this.config.baseUrl.includes('?') ? '&' : '?';
    url = `${this.config.baseUrl}${separator}${this.config.paramKey}=${encoded}`;
  }

  return { url, length: url.length, state };
}

parseUrl(url: string): ShareableState | null {
  const encoded = this.extractEncodedState(url);
  if (!encoded) { return null; }
  return this.decodeState(encoded);
}

parseCurrentUrl(): ShareableState | null {
  if (typeof window === 'undefined') { return null; }

  let encoded: string | null = null;

  // Try hash first
  if (window.location.hash.includes(`${this.config.paramKey}=`)) {
    const match = window.location.hash.match(new RegExp(`${this.config.paramKey}=([^&]*)`));
    if (match?.[1]) { encoded = match[1]; }
  }

  // Try query params
  if (!encoded && window.location.search.includes(`${this.config.paramKey}=`)) {
    const params = new URLSearchParams(window.location.search);
    encoded = params.get(this.config.paramKey);
  }

  if (!encoded) { return null; }
  return this.decodeState(encoded);
}
```

_Code Annotations:_

- `generateUrl` appends the encoded state as either a hash fragment (`#key=value`) or query parameter (`?key=value` / `&key=value` if a `?` already exists).
- `parseUrl` delegates to `extractEncodedState` which uses regex to pull the value from either the hash or query portion of an arbitrary URL string.
- `parseCurrentUrl` checks `window.location.hash` first (hash mode is default), then falls back to `window.location.search` via `URLSearchParams` — handles both placement modes transparently.

### The Math Connection

Hash fragments are client-only by HTTP specification: the fragment `#...` is stripped by browsers before sending the request to the server. This means the server never sees the state data — essential for privacy when sharing URLs that might contain user-created vectors.

### The 'Why'

**Hash mode as default:** Hash URLs keep state entirely client-side, preventing server logs from recording the encoded state. This is a privacy-first default; query mode is available for CDN-cacheable scenarios but should be opt-in.

---

## Block 3: Length Validation & Truncation

### The Logic

`checkUrlLength(encoded)` returns `{ safe, length, limit }` where `limit` is 2048 (conservative IE-safe) or configurable. `isSafe` is `length <= limit`. If the encoded state exceeds the limit, `truncateForUrl(state)` removes non-essential data (computed results, redundant viewport info) and re-encodes.

```typescript
private compactState(state: ShareableState): Record<string, unknown> {
  const compact: Record<string, unknown> = {};

  if (state.vectors && state.vectors.length > 0) {
    compact.v = state.vectors.map((v) => {
      const arr: (string | number)[] = [v.id, this.round(v.x), this.round(v.y)];
      if (v.z !== undefined) arr.push(this.round(v.z));
      if (v.color) arr.push(v.color);
      return arr;
    });
  }

  if (state.matrices && state.matrices.length > 0) {
    compact.m = state.matrices.map((m) =>
      [m.id, this.round(m.m00), this.round(m.m01), this.round(m.m02),
       this.round(m.m10), this.round(m.m11), this.round(m.m12),
       this.round(m.m20), this.round(m.m21), this.round(m.m22),
       m.color].filter((val) => val !== undefined)
    );
  }

  // ... transformations, settings, viewState, viewState3D compaction
  if (state.settings) {
    const s = state.settings;
    const settings: Record<string, unknown> = {};
    if (s.showGrid !== true) settings.grid = s.showGrid;
    // ... only non-default settings are included
    if (Object.keys(settings).length > 0) { compact.s = settings; }
  }

  return compact;
}

expandState(compact: Record<string, unknown>): ShareableState {
  const state: ShareableState = {};

  if (compact.v && Array.isArray(compact.v)) {
    state.vectors = (compact.v as unknown[][]).map((arr) => ({
      id: String(arr[0]), x: Number(arr[1]), y: Number(arr[2]),
      color: arr[3] as string,
    }));
  }
  if (compact.m && Array.isArray(compact.m)) {
    state.matrices = (compact.m as unknown[][]).map((arr) => ({
      id: String(arr[0]),
      m00: Number(arr[1]), m01: Number(arr[2]), m02: Number(arr[3]),
      m10: Number(arr[4]), m11: Number(arr[5]), m12: Number(arr[6]),
      m20: Number(arr[7]), m21: Number(arr[8]), m22: Number(arr[9]),
      color: arr[10] as string,
    }));
  }
  // ... transformations, settings, viewState expansion with defaults
  return state;
}
```

_Code Annotations:_

- `compactState` converts verbose keyed objects into positional arrays: a vector `{ id, x, y, z?, color? }` becomes `[id, x, y, z?, color?]`, eliminating all property-name overhead.
- Settings compaction only includes values that differ from defaults — `showGrid: true` (the default) is omitted entirely, further shrinking the payload.
- `expandState` reconstructs the full `ShareableState` by mapping positional array indices back to named properties, using `??` defaults for any missing optional fields.
- The `filter((val) => val !== undefined)` on matrix arrays strips trailing `undefined` color fields, saving a few bytes per matrix.

### The 'Why'

**2048-char conservative limit:** While modern browsers support URLs up to 64K+ characters, email clients, chat platforms, and some proxies truncate long URLs. The 2048 limit ensures the share link works across all transport channels.

---

## Key Functions & Methods

| Method                               | Description                                |
| ------------------------------------ | ------------------------------------------ |
| `encode(state)`                      | Serialize + compact + Base64 encode state  |
| `decode(urlString)`                  | Base64 decode + expand + deserialize state |
| `buildUrl(state, mode?)`             | Construct full shareable URL               |
| `parseUrl(url)`                      | Extract and decode state from URL          |
| `checkUrlLength(encoded)`            | Validate URL length against limit          |
| `truncateForUrl(state)`              | Strip non-essential data to reduce size    |
| `getConfig()` / `setConfig(partial)` | Configuration access                       |

## System Dependencies

- `btoa()` / `atob()` (browser Base64)
- `window.location` for URL construction
- `JSON.stringify` / `JSON.parse`

## ⚠️ Edge Cases & Stability Concerns

- **Unicode in state values:** `btoa()` fails on non-Latin1 characters. Values containing Unicode must be `encodeURIComponent`-encoded before Base64, or `btoa` throws `DOMException`.
- **State too large for any mode:** Even after truncation, complex scenes with many vectors/results may exceed URL limits. No fallback to shortened-URL-service integration exists.
- **Key collision in compaction:** If the state object has properties named `"v"` or `"m"` natively, `compactKeys` overwrites them during expansion, producing incorrect state.
