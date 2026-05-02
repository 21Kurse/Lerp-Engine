/**
 * Tests for ShareUrl - Base64-encoded Shareable URLs
 * @jest-environment jsdom
 */
import {
  ShareUrl,
  createShareUrl,
  ShareableState,
} from '../../../src/features/persistence/ShareUrl';

describe('ShareUrl', () => {
  test('should create instance', () => {
    const shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000' });
    expect(shareUrl).toBeInstanceOf(ShareUrl);
  });

  test('should create via factory function', () => {
    const factoryShare = createShareUrl({ baseUrl: 'http://localhost:3000' });
    expect(factoryShare).toBeInstanceOf(ShareUrl);
  });

  test('should handle custom base URL', () => {
    const customShare = new ShareUrl({ baseUrl: 'https://example.com' });
    expect(customShare.getConfig().baseUrl).toBe('https://example.com');
  });
});

describe('encodeState', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    // Use minify: false to store full JSON format for easier debugging
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000', minify: false });
  });

  test('should encode state to base64 string', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
      matrices: [],
    };

    const encoded = shareUrl.encodeState(state);
    expect(encoded).toBeTruthy();
    expect(typeof encoded).toBe('string');
  });

  test('should decode back to original state', () => {
    const state: ShareableState = {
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
      viewState: { zoom: 1, panX: 0, panY: 0 },
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded?.vectors).toHaveLength(1);
    expect(decoded?.vectors?.[0].id).toBe('v1');
  });

  test('should handle empty state', () => {
    const state: ShareableState = {};
    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
  });

  test('should return null for invalid base64', () => {
    const result = shareUrl.decodeState('!!!invalid-base64!!!');
    expect(result).toBeNull();
  });
});

describe('generateUrl', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000' });
  });

  test('should generate URL with encoded state', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
    };

    const result = shareUrl.generateUrl(state);

    expect(result.url).toContain('http://localhost:3000');
    expect(result.url).toContain('state=');
    expect(result.length).toBeGreaterThan(0);
  });

  test('should include URL length', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
    };

    const result = shareUrl.generateUrl(state);
    expect(result.length).toBe(result.url.length);
  });

  test('should use hash format when configured', () => {
    const hashShare = new ShareUrl({ baseUrl: 'http://localhost:3000', useHash: true });
    const state: ShareableState = { vectors: [{ id: 'v1', x: 1, y: 1 }] };

    const result = hashShare.generateUrl(state);
    expect(result.url).toContain('#state=');
  });

  test('should use query format by default', () => {
    const state: ShareableState = { vectors: [{ id: 'v1', x: 1, y: 1 }] };
    const result = shareUrl.generateUrl(state);

    expect(result.url).toContain('?state=');
    expect(result.url).not.toContain('#state=');
  });

  test('should use & separator if URL already has query params', () => {
    const shareWithQuery = new ShareUrl({ baseUrl: 'http://localhost:3000?existing=value' });
    const state: ShareableState = { vectors: [{ id: 'v1', x: 1, y: 1 }] };

    const result = shareWithQuery.generateUrl(state);
    expect(result.url).toContain('existing=value&state=');
  });
});

describe('parseUrl', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000', minify: false });
  });

  test('should parse URL and extract state', () => {
    const originalState: ShareableState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
      matrices: [],
    };

    const encoded = shareUrl.encodeState(originalState);
    const url = `http://localhost:3000?state=${encoded}`;

    const parsed = shareUrl.parseUrl(url);

    expect(parsed).toBeTruthy();
    expect(parsed?.vectors).toHaveLength(1);
    expect(parsed?.vectors?.[0].id).toBe('v1');
  });

  test('should return null for URL without state param', () => {
    const result = shareUrl.parseUrl('http://localhost:3000');
    expect(result).toBeNull();
  });

  test('should return null for invalid state', () => {
    const result = shareUrl.parseUrl('http://localhost:3000?state=!!!invalid!!!');
    expect(result).toBeNull();
  });
});

describe('compactState', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    // minify: true enables compact format with rounding
    shareUrl = new ShareUrl({ minify: true, baseUrl: 'http://localhost:3000' });
  });

  test('should compact vectors to short format', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10.123456, y: 20.987654 }],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded?.vectors).toHaveLength(1);
    // Values should be rounded to precision (4 decimal places by default)
    expect(decoded!.vectors![0].x).toBeCloseTo(10.1235, 4);
    expect(decoded!.vectors![0].y).toBeCloseTo(20.9877, 4);
  });

  test('should preserve color when not default', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10, y: 20, color: '#ff0000' }],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded?.vectors?.[0].color).toBe('#ff0000');
  });

  test('should handle matrices', () => {
    const state: ShareableState = {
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
        },
      ],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded?.matrices).toHaveLength(1);
    expect(decoded!.matrices![0].id).toBe('m1');
  });

  test('should handle transformations', () => {
    const state: ShareableState = {
      transformations: [
        {
          id: 't1',
          type: 'rotate',
          params: { angle: Math.PI / 2 },
        },
      ],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded?.transformations).toHaveLength(1);
    expect(decoded!.transformations![0].type).toBe('rotate');
  });
});

describe('expandState', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000' });
  });

  test('should expand compact format to full state', () => {
    const compact = {
      v: [['v1', 10, 20, '#ff0000']],
      m: [['m1', 1, 0, 0, 0, 1, 0, 0, 0, 1, '#00ff00']],
    };

    const expanded = shareUrl.expandState(compact);

    expect(expanded.vectors).toHaveLength(1);
    expect(expanded.vectors?.[0].id).toBe('v1');
    expect(expanded.vectors?.[0].x).toBe(10);
    expect(expanded.vectors?.[0].y).toBe(20);

    expect(expanded.matrices).toHaveLength(1);
    expect(expanded.matrices?.[0].id).toBe('m1');
  });

  test('should handle settings', () => {
    const compact = {
      s: {
        grid: false,
        axes: true,
        gridColor: '#ffffff',
      },
    };

    const expanded = shareUrl.expandState(compact);

    expect(expanded.settings).toBeDefined();
    expect(expanded.settings?.showGrid).toBe(false);
    expect(expanded.settings?.gridColor).toBe('#ffffff');
  });

  test('should handle view state', () => {
    const compact = {
      view: {
        zoom: 2,
        panX: 100,
        panY: 200,
      },
    };

    const expanded = shareUrl.expandState(compact);

    expect(expanded.viewState).toBeDefined();
    expect(expanded.viewState?.zoom).toBe(2);
    expect(expanded.viewState?.panX).toBe(100);
  });
});

describe('getUrlLength', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000' });
  });

  test('should return correct URL length', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10, y: 20 }],
    };

    const length = shareUrl.getUrlLength(state);
    expect(length).toBeGreaterThan(0);
  });

  test('should increase with more data', () => {
    const smallState: ShareableState = {
      vectors: [{ id: 'v1', x: 1, y: 1 }],
    };

    const largeState: ShareableState = {
      vectors: [
        { id: 'v1', x: 1, y: 1 },
        { id: 'v2', x: 2, y: 2 },
        { id: 'v3', x: 3, y: 3 },
        { id: 'v4', x: 4, y: 4 },
      ],
    };

    const smallLength = shareUrl.getUrlLength(smallState);
    const largeLength = shareUrl.getUrlLength(largeState);

    expect(largeLength).toBeGreaterThan(smallLength);
  });
});

describe('isUrlTooLong', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000' });
  });

  test('should return false for short URLs', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 1, y: 1 }],
    };

    expect(shareUrl.isUrlTooLong(state)).toBe(false);
  });

  test('should return true for long URLs', () => {
    const vectors = Array.from({ length: 100 }, (_, i) => ({
      id: `v${i}`,
      x: i,
      y: i * 2,
    }));

    const state: ShareableState = { vectors };
    expect(shareUrl.isUrlTooLong(state, 500)).toBe(true);
  });
});

describe('configuration', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000' });
  });

  test('should return default configuration', () => {
    const config = shareUrl.getConfig();

    expect(config.paramKey).toBe('state');
    expect(config.useHash).toBe(false);
    expect(config.minify).toBe(true);
    expect(config.precision).toBe(4);
  });

  test('should update configuration', () => {
    shareUrl.setConfig({
      paramKey: 'data',
      useHash: true,
      minify: false,
      precision: 6,
    });

    const config = shareUrl.getConfig();
    expect(config.paramKey).toBe('data');
    expect(config.useHash).toBe(true);
    expect(config.minify).toBe(false);
    expect(config.precision).toBe(6);
  });
});

describe('precision', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    // minify: true enables compact format which applies rounding
    shareUrl = new ShareUrl({ precision: 2, baseUrl: 'http://localhost:3000', minify: true });
  });

  test('should round to configured precision', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10.123456, y: 20.987654 }],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded!.vectors![0].x).toBeCloseTo(10.12, 2);
    expect(decoded!.vectors![0].y).toBeCloseTo(20.99, 2);
  });

  test('should handle different precision values', () => {
    const highPrecision = new ShareUrl({
      precision: 6,
      baseUrl: 'http://localhost:3000',
      minify: true,
    });
    const lowPrecision = new ShareUrl({
      precision: 1,
      baseUrl: 'http://localhost:3000',
      minify: true,
    });

    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 10.123456, y: 20.987654 }],
    };

    const highDecoded = highPrecision.decodeState(highPrecision.encodeState(state));
    const lowDecoded = lowPrecision.decodeState(lowPrecision.encodeState(state));

    expect(highDecoded).toBeTruthy();
    expect(lowDecoded).toBeTruthy();
    expect(highDecoded!.vectors![0].x).toBeCloseTo(10.123456, 6);
    expect(lowDecoded!.vectors![0].x).toBeCloseTo(10.1, 1);
  });
});

describe('edge cases', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ baseUrl: 'http://localhost:3000', minify: false });
  });

  test('should handle special characters in IDs', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v-1_test.example', x: 10, y: 20 }],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded?.vectors?.[0].id).toBe('v-1_test.example');
  });

  test('should handle large numbers', () => {
    const state: ShareableState = {
      vectors: [{ id: 'v1', x: 9999999, y: -9999999 }],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
    expect(decoded?.vectors).toHaveLength(1);
    expect(decoded!.vectors![0].x).toBe(9999999);
    expect(decoded!.vectors![0].y).toBe(-9999999);
  });

  test('should handle empty arrays', () => {
    const state: ShareableState = {
      vectors: [],
      matrices: [],
      transformations: [],
    };

    const encoded = shareUrl.encodeState(state);
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
  });

  test('should handle undefined state', () => {
    const encoded = shareUrl.encodeState({});
    const decoded = shareUrl.decodeState(encoded);

    expect(decoded).toBeTruthy();
  });
});

describe('round trip', () => {
  let shareUrl: ShareUrl;

  beforeEach(() => {
    shareUrl = new ShareUrl({ precision: 4, baseUrl: 'http://localhost:3000', minify: false });
  });

  test('should preserve full state through encode/decode cycle', () => {
    const originalState: ShareableState = {
      vectors: [
        { id: 'v1', x: 10, y: 20, color: '#ff0000' },
        { id: 'v2', x: -5, y: 15, color: '#00ff00' },
      ],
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
          color: '#0000ff',
        },
      ],
      transformations: [
        {
          id: 't1',
          type: 'rotate',
          params: { angle: 1.5708 },
        },
      ],
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: false,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
      },
      viewState: {
        zoom: 2.5,
        panX: 100,
        panY: -200,
      },
    };

    const url = shareUrl.generateUrl(originalState);
    const parsed = shareUrl.parseUrl(url.url);

    expect(parsed).toBeTruthy();
    expect(parsed?.vectors).toHaveLength(2);
    expect(parsed?.matrices).toHaveLength(1);
    expect(parsed?.transformations).toHaveLength(1);
    expect(parsed?.viewState?.zoom).toBe(2.5);
  });
});
