/**
 * Shared mock canvas for test files
 *
 * jsdom does not implement the Canvas 2D API, so `getContext('2d')` returns
 * null and any code that draws immediately throws. We attach a stub 2D context
 * that accepts every call and returns harmless values.
 */

/** Property reads that must return a value instead of a callable. */
const STYLE_DEFAULTS: Record<string, unknown> = {
  fillStyle: '#000000',
  strokeStyle: '#000000',
  lineWidth: 1,
  lineCap: 'butt',
  lineJoin: 'miter',
  miterLimit: 10,
  lineDashOffset: 0,
  font: '10px sans-serif',
  textAlign: 'start',
  textBaseline: 'alphabetic',
  globalAlpha: 1,
  globalCompositeOperation: 'source-over',
  shadowBlur: 0,
  shadowColor: 'rgba(0, 0, 0, 0)',
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  filter: 'none',
  direction: 'inherit',
  imageSmoothingEnabled: true,
  imageSmoothingQuality: 'low',
};

/** Methods whose return value the code under test may actually read. */
const METHOD_RESULTS: Record<string, () => unknown> = {
  measureText: () => ({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 }),
  getLineDash: () => [],
  getImageData: () => ({ data: new Uint8ClampedArray(0), width: 0, height: 0 }),
  createImageData: () => ({ data: new Uint8ClampedArray(0), width: 0, height: 0 }),
  isPointInPath: () => false,
  isPointInStroke: () => false,
  createLinearGradient: () => ({ addColorStop: () => {} }),
  createRadialGradient: () => ({ addColorStop: () => {} }),
  createConicGradient: () => ({ addColorStop: () => {} }),
  createPattern: () => null,
};

/** Build a stub CanvasRenderingContext2D. Every unknown method is a jest.fn(). */
export const createMockContext2D = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const target: Record<string | symbol, unknown> = { canvas, ...STYLE_DEFAULTS };

  return new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop];
      if (typeof prop === 'symbol') return undefined;
      const impl = METHOD_RESULTS[prop];
      const fn = impl ? jest.fn(impl) : jest.fn();
      obj[prop] = fn;
      return fn;
    },
    set(obj, prop, value) {
      obj[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
};

export const createMockCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;

  const ctx = createMockContext2D(canvas);
  Object.defineProperty(canvas, 'getContext', {
    configurable: true,
    writable: true,
    value: (contextId: string) => (contextId === '2d' ? ctx : null),
  });

  return canvas;
};
