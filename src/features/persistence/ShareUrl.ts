/**
 * ShareUrl - Base64-encoded Shareable URLs
 *
 * Provides URL-based state sharing for workspace:
 * - Encode workspace state to base64 URL parameters
 * - Decode URL parameters back to workspace state
 * - Compression for shorter URLs
 * - Version-aware encoding
 * - Hash-based or query-based URLs
 */

export interface ShareableState {
  vectors?: Array<{ id: string; x: number; y: number; z?: number; color?: string }>;
  matrices?: Array<{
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
  transformations?: Array<{
    id: string;
    type: string;
    params: Record<string, number>;
  }>;
  settings?: {
    showGrid: boolean;
    showAxes: boolean;
    showVectors: boolean;
    showMatrices: boolean;
    gridColor: string;
    axesColor: string;
    renderMode?: '2d' | '3d';
  };
  viewState?: {
    zoom: number;
    panX: number;
    panY: number;
  };
  viewState3D?: {
    azimuth: number;
    elevation: number;
    distance: number;
  };
}

export interface ShareUrlConfig {
  baseUrl: string;
  paramKey: string;
  useHash: boolean;
  minify: boolean;
  precision: number;
}

export interface EncodedUrl {
  url: string;
  length: number;
  state: ShareableState;
}

/**
 * ShareUrl class for generating and parsing shareable URLs.
 */
export class ShareUrl {
  private config: Required<ShareUrlConfig>;

  constructor(config?: Partial<ShareUrlConfig>) {
    this.config = {
      baseUrl:
        config?.baseUrl ?? (typeof window !== 'undefined' ? window.location?.origin || '' : ''),
      paramKey: config?.paramKey ?? 'state',
      useHash: config?.useHash ?? false,
      minify: config?.minify ?? true,
      precision: config?.precision ?? 4,
    };
  }

  /**
   * Encode workspace state to base64 string.
   */
  encodeState(state: ShareableState): string {
    const compact = this.config.minify ? this.compactState(state) : state;
    const json = JSON.stringify(compact);
    return this.safeBase64Encode(json);
  }

  /**
   * Decode base64 string back to workspace state.
   */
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

  /**
   * Generate a shareable URL from workspace state.
   */
  generateUrl(state: ShareableState): EncodedUrl {
    const encoded = this.encodeState(state);
    let url: string;

    if (this.config.useHash) {
      url = `${this.config.baseUrl}#${this.config.paramKey}=${encoded}`;
    } else {
      const separator = this.config.baseUrl.includes('?') ? '&' : '?';
      url = `${this.config.baseUrl}${separator}${this.config.paramKey}=${encoded}`;
    }

    return {
      url,
      length: url.length,
      state,
    };
  }

  /**
   * Parse a URL and extract workspace state.
   */
  parseUrl(url: string): ShareableState | null {
    const encoded = this.extractEncodedState(url);
    if (!encoded) {
      return null;
    }

    return this.decodeState(encoded);
  }

  /**
   * Extract encoded state from current URL.
   */
  parseCurrentUrl(): ShareableState | null {
    if (typeof window === 'undefined') {
      return null;
    }

    let encoded: string | null = null;

    // Try hash first
    if (window.location.hash.includes(`${this.config.paramKey}=`)) {
      const match = window.location.hash.match(new RegExp(`${this.config.paramKey}=([^&]*)`));
      if (match?.[1]) {
        encoded = match[1];
      }
    }

    // Try query params
    if (!encoded && window.location.search.includes(`${this.config.paramKey}=`)) {
      const params = new URLSearchParams(window.location.search);
      encoded = params.get(this.config.paramKey);
    }

    if (!encoded) {
      return null;
    }

    return this.decodeState(encoded);
  }

  /**
   * Extract encoded state from any URL.
   */
  private extractEncodedState(url: string): string | null {
    // Check if it's a hash URL
    if (url.includes('#')) {
      const hashMatch = url.match(/#.*?([a-zA-Z]+)=([^&]*)/);
      if (hashMatch?.[2]) {
        return hashMatch[2];
      }
    }

    // Check if it's a query URL
    const queryMatch = url.match(/[?&]([a-zA-Z]+)=([^&]*)/);
    if (queryMatch?.[2]) {
      return queryMatch[2];
    }

    return null;
  }

  /**
   * Compact state by removing undefined and default values.
   */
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
        [
          m.id,
          this.round(m.m00),
          this.round(m.m01),
          this.round(m.m02),
          this.round(m.m10),
          this.round(m.m11),
          this.round(m.m12),
          this.round(m.m20),
          this.round(m.m21),
          this.round(m.m22),
          m.color,
        ].filter((val) => val !== undefined)
      );
    }

    if (state.transformations && state.transformations.length > 0) {
      compact.t = state.transformations.map((t) => [t.id, t.type, t.params]);
    }

    if (state.settings) {
      const s = state.settings;
      const settings: Record<string, unknown> = {};
      if (s.showGrid !== true) settings.grid = s.showGrid;
      if (s.showAxes !== true) settings.axes = s.showAxes;
      if (s.showVectors !== true) settings.vectors = s.showVectors;
      if (s.showMatrices !== true) settings.matrices = s.showMatrices;
      if (s.gridColor !== '#374151') settings.gridColor = s.gridColor;
      if (s.axesColor !== '#6b7280') settings.axesColor = s.axesColor;
      if (s.renderMode) settings.renderMode = s.renderMode;
      if (Object.keys(settings).length > 0) {
        compact.s = settings;
      }
    }

    if (state.viewState) {
      const v = state.viewState;
      const view: Record<string, unknown> = {};
      if (v.zoom !== 1) view.zoom = this.round(v.zoom);
      if (v.panX !== 0) view.panX = this.round(v.panX);
      if (v.panY !== 0) view.panY = this.round(v.panY);
      if (Object.keys(view).length > 0) {
        compact.view = view;
      }
    }

    if (state.viewState3D) {
      const v3 = state.viewState3D;
      const view3: Record<string, unknown> = {};
      if (v3.azimuth !== 0) view3.az = this.round(v3.azimuth);
      if (v3.elevation !== 0) view3.el = this.round(v3.elevation);
      if (v3.distance !== 1) view3.dist = this.round(v3.distance);
      if (Object.keys(view3).length > 0) {
        compact.view3d = view3;
      }
    }

    return compact;
  }

  /**
   * Expand compacted state back to full format.
   */
  expandState(compact: Record<string, unknown>): ShareableState {
    const state: ShareableState = {};

    if (compact.v && Array.isArray(compact.v)) {
      state.vectors = (compact.v as unknown[][]).map((arr) => ({
        id: String(arr[0]),
        x: Number(arr[1]),
        y: Number(arr[2]),
        color: arr[3] as string,
      }));
    }

    if (compact.m && Array.isArray(compact.m)) {
      state.matrices = (compact.m as unknown[][]).map((arr) => ({
        id: String(arr[0]),
        m00: Number(arr[1]),
        m01: Number(arr[2]),
        m02: Number(arr[3]),
        m10: Number(arr[4]),
        m11: Number(arr[5]),
        m12: Number(arr[6]),
        m20: Number(arr[7]),
        m21: Number(arr[8]),
        m22: Number(arr[9]),
        color: arr[10] as string,
      }));
    }

    if (compact.t && Array.isArray(compact.t)) {
      state.transformations = (compact.t as unknown[][]).map((arr) => ({
        id: String(arr[0]),
        type: String(arr[1]),
        params: arr[2] as Record<string, number>,
      }));
    }

    if (compact.s) {
      const s = compact.s as Record<string, unknown>;
      state.settings = {
        showGrid: (s.grid as boolean) ?? true,
        showAxes: (s.axes as boolean) ?? true,
        showVectors: (s.vectors as boolean) ?? true,
        showMatrices: (s.matrices as boolean) ?? true,
        gridColor: (s.gridColor as string) ?? '#374151',
        axesColor: (s.axesColor as string) ?? '#6b7280',
      };
    }

    if (compact.view) {
      const v = compact.view as Record<string, unknown>;
      state.viewState = {
        zoom: (v.zoom as number) ?? 1,
        panX: (v.panX as number) ?? 0,
        panY: (v.panY as number) ?? 0,
      };
    }

    return state;
  }

  /**
   * Round number to configured precision.
   */
  private round(value: number): number {
    const multiplier = Math.pow(10, this.config.precision);
    return Math.round(value * multiplier) / multiplier;
  }

  /**
   * Safe base64 encode that works with URLs.
   */
  private safeBase64Encode(str: string): string {
    if (typeof window !== 'undefined') {
      // Browser: encode UTF-8 string to base64
      const utf8Bytes = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) =>
        String.fromCharCode(parseInt(p1, 16))
      );
      return btoa(utf8Bytes);
    }
    // Node.js fallback
    return Buffer.from(str, 'utf8').toString('base64');
  }

  /**
   * Safe base64 decode that works with URLs.
   */
  private safeBase64Decode(b64: string): string {
    // Use Node.js Buffer if available (works in both Node and modern browsers)
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(b64, 'base64').toString('utf-8');
    }
    // Browser fallback with TextDecoder
    if (typeof atob !== 'undefined') {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      if (typeof TextDecoder !== 'undefined') {
        return new TextDecoder().decode(bytes);
      }
      // Fallback for older browsers
      return bytes.toString();
    }
    return b64;
  }

  /**
   * Get URL length for a given state.
   */
  getUrlLength(state: ShareableState): number {
    return this.generateUrl(state).length;
  }

  /**
   * Check if URL is too long for typical browser limits.
   */
  isUrlTooLong(state: ShareableState, maxLength: number = 2000): boolean {
    return this.getUrlLength(state) > maxLength;
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<ShareUrlConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get configuration.
   */
  getConfig(): ShareUrlConfig {
    return { ...this.config };
  }
}

/**
 * Create ShareUrl instance.
 */
export function createShareUrl(config?: Partial<ShareUrlConfig>): ShareUrl {
  return new ShareUrl(config);
}
