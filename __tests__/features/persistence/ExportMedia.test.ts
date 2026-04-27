/**
 * Tests for ExportMedia - PNG/GIF Media Export
 * @jest-environment jsdom
 */
import {
  ExportMedia,
  createExportMedia,
  FrameCapture,
} from '../../../src/features/persistence/ExportMedia';

// Mock canvas methods that JSDOM doesn't fully support
const mockCanvasContext = {
  fillRect: jest.fn(),
  drawImage: jest.fn(),
  scale: jest.fn(),
  fillStyle: '',
};

const mockToDataURL = function (type?: string, quality?: number) {
  return `data:${type || 'image/png'};base64,testdata`;
};

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = function () {
    return mockCanvasContext as unknown as CanvasRenderingContext2D;
  } as any;
  HTMLCanvasElement.prototype.toDataURL = mockToDataURL as any;
});

describe('ExportMedia', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should create instance', () => {
    expect(exporter).toBeInstanceOf(ExportMedia);
  });

  test('should create via factory function', () => {
    const factoryExporter = createExportMedia();
    expect(factoryExporter).toBeInstanceOf(ExportMedia);
  });

  test('should handle custom configuration', () => {
    const customExporter = new ExportMedia({
      format: 'jpeg',
      quality: 0.8,
      scale: 2,
      backgroundColor: '#ff0000',
      gifFrameDuration: 200,
    });

    const config = customExporter.getConfig();
    expect(config.format).toBe('jpeg');
    expect(config.quality).toBe(0.8);
    expect(config.scale).toBe(2);
    expect(config.backgroundColor).toBe('#ff0000');
    expect(config.gifFrameDuration).toBe(200);
  });
});

describe('exportToPng', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should export canvas as PNG', () => {
    const result = exporter.exportToPng(canvas);

    expect(result.dataUrl).toBeTruthy();
    expect(result.dataUrl).toContain('data:image/png');
    expect(result.format).toBe('png');
  });

  test('should include dimensions in result', () => {
    const result = exporter.exportToPng(canvas);

    expect(result.width).toBe(100);
    expect(result.height).toBe(100);
  });

  test('should scale export when specified', () => {
    const result = exporter.exportToPng(canvas, { scale: 2 });

    expect(result.width).toBe(200);
    expect(result.height).toBe(200);
  });

  test('should use default scale from config', () => {
    const scaledExporter = new ExportMedia({ scale: 3 });
    const result = scaledExporter.exportToPng(canvas);

    expect(result.width).toBe(300);
    expect(result.height).toBe(300);
  });

  test('should calculate size', () => {
    const result = exporter.exportToPng(canvas);

    expect(result.size).toBeGreaterThan(0);
  });

  test('should use background color from config', () => {
    const result = exporter.exportToPng(canvas);

    expect(result.dataUrl).toBeTruthy();
  });
});

describe('exportToJpeg', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should export canvas as JPEG', () => {
    const result = exporter.exportToJpeg(canvas);

    expect(result.dataUrl).toBeTruthy();
    expect(result.dataUrl).toContain('data:image/jpeg');
    expect(result.format).toBe('jpeg');
  });

  test('should respect quality setting', () => {
    const lowQuality = exporter.exportToJpeg(canvas, { quality: 0.5 });
    const highQuality = exporter.exportToJpeg(canvas, { quality: 1 });

    expect(lowQuality.size).toBeGreaterThan(0);
    expect(highQuality.size).toBeGreaterThan(0);
  });

  test('should include dimensions', () => {
    const result = exporter.exportToJpeg(canvas);

    expect(result.width).toBe(100);
    expect(result.height).toBe(100);
  });

  test('should scale export', () => {
    const result = exporter.exportToJpeg(canvas, { scale: 2 });

    expect(result.width).toBe(200);
    expect(result.height).toBe(200);
  });
});

describe('exportToWebp', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should export canvas as WebP', () => {
    const result = exporter.exportToWebp(canvas);

    expect(result.dataUrl).toBeTruthy();
    expect(result.dataUrl).toContain('data:image/webp');
    expect(result.format).toBe('webp');
  });

  test('should respect quality setting', () => {
    const result = exporter.exportToWebp(canvas, { quality: 0.5 });

    expect(result.dataUrl).toBeTruthy();
    expect(result.format).toBe('webp');
  });

  test('should include dimensions', () => {
    const result = exporter.exportToWebp(canvas);

    expect(result.width).toBe(100);
    expect(result.height).toBe(100);
  });
});

describe('export (generic)', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should export as PNG by default', () => {
    const result = exporter.export(canvas);

    expect(result.format).toBe('png');
  });

  test('should export as PNG when specified', () => {
    const result = exporter.export(canvas, 'png');

    expect(result.format).toBe('png');
    expect(result.dataUrl).toContain('image/png');
  });

  test('should export as JPEG when specified', () => {
    const result = exporter.export(canvas, 'jpeg');

    expect(result.format).toBe('jpeg');
    expect(result.dataUrl).toContain('image/jpeg');
  });

  test('should export as WebP when specified', () => {
    const result = exporter.export(canvas, 'webp');

    expect(result.format).toBe('webp');
    expect(result.dataUrl).toContain('image/webp');
  });

  test('should use configured format', () => {
    const jpegExporter = new ExportMedia({ format: 'jpeg' });
    const result = jpegExporter.export(canvas);

    expect(result.format).toBe('jpeg');
  });
});

describe('captureFrame', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should capture frame from canvas', () => {
    const frame = exporter.captureFrame(canvas);

    expect(frame).toBeTruthy();
    expect(frame.dataUrl).toContain('data:image');
    expect(frame.width).toBe(100);
    expect(frame.height).toBe(100);
  });

  test('should generate auto ID', () => {
    const frame = exporter.captureFrame(canvas);

    expect(frame.id).toMatch(/frame-\d+/);
  });

  test('should use provided ID', () => {
    const frame = exporter.captureFrame(canvas, 'custom-frame');

    expect(frame.id).toBe('custom-frame');
  });

  test('should include timestamp', () => {
    const before = Date.now();
    const frame = exporter.captureFrame(canvas);
    const after = Date.now();

    expect(frame.timestamp).toBeGreaterThanOrEqual(before);
    expect(frame.timestamp).toBeLessThanOrEqual(after);
  });

  test('should store frame in captured frames', () => {
    exporter.captureFrame(canvas);

    expect(exporter.getFrameCount()).toBe(1);
  });

  test('should capture multiple frames', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    expect(exporter.getFrameCount()).toBe(3);
  });
});

describe('clearFrames', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should clear all captured frames', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    exporter.clearFrames();

    expect(exporter.getFrameCount()).toBe(0);
  });

  test('should not affect canvas after clearing', () => {
    exporter.captureFrame(canvas);
    exporter.clearFrames();

    const newFrame = exporter.captureFrame(canvas);
    expect(newFrame.id).toBe('frame-0');
  });
});

describe('getFrames', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should return copy of frames', () => {
    exporter.captureFrame(canvas);
    const frames = exporter.getFrames();

    expect(frames).toHaveLength(1);

    // Modifying returned array should not affect internal state
    frames.length = 0;
    expect(exporter.getFrameCount()).toBe(1);
  });

  test('should return empty array when no frames', () => {
    const frames = exporter.getFrames();

    expect(frames).toEqual([]);
  });
});

describe('exportFrames', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should export captured frames', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    const results = exporter.exportFrames('png');

    expect(results).toHaveLength(2);
    results.forEach((result) => {
      expect(result.format).toBe('png');
      expect(result.dataUrl).toBeTruthy();
    });
  });

  test('should return empty array when no frames', () => {
    const results = exporter.exportFrames('png');

    expect(results).toEqual([]);
  });

  test('should export as specified format', () => {
    exporter.captureFrame(canvas);

    const jpegResults = exporter.exportFrames('jpeg');
    expect(jpegResults[0].format).toBe('jpeg');

    const webpResults = exporter.exportFrames('webp');
    expect(webpResults[0].format).toBe('webp');
  });
});

describe('download', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should create download link', () => {
    const result = exporter.exportToPng(canvas);

    expect(() => {
      exporter.download(result, 'test.png');
    }).not.toThrow();
  });

  test('should use provided filename', () => {
    const result = exporter.exportToPng(canvas);

    expect(() => {
      exporter.download(result, 'custom-name.png');
    }).not.toThrow();
  });
});

describe('downloadFramesAsSequence', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should download frames as sequence', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    expect(() => {
      exporter.downloadFramesAsSequence('frame', 'png');
    }).not.toThrow();
  });

  test('should use provided prefix', () => {
    exporter.captureFrame(canvas);

    expect(() => {
      exporter.downloadFramesAsSequence('my_animation', 'png');
    }).not.toThrow();
  });
});

describe('getGifInfo', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should return GIF info with frames', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    const info = exporter.getGifInfo();

    expect(info.frames).toHaveLength(2);
    expect(info.duration).toBe(100); // default
    expect(info.width).toBe(100);
    expect(info.height).toBe(100);
  });

  test('should include total duration', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    const info = exporter.getGifInfo();

    expect(info.totalDuration).toBe(300); // 3 frames * 100ms
  });

  test('should use configured frame duration', () => {
    const customExporter = new ExportMedia({ gifFrameDuration: 200 });
    customExporter.captureFrame(canvas);
    customExporter.captureFrame(canvas);

    const info = customExporter.getGifInfo();

    expect(info.duration).toBe(200);
    expect(info.totalDuration).toBe(400);
  });

  test('should return zero dimensions when no frames', () => {
    const info = exporter.getGifInfo();

    expect(info.width).toBe(0);
    expect(info.height).toBe(0);
  });
});

describe('getGifEncoderConfig', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should return encoder configuration', () => {
    exporter.captureFrame(canvas);

    const config = exporter.getGifEncoderConfig();

    expect(config.width).toBe(100);
    expect(config.height).toBe(100);
    expect(config.frames).toHaveLength(1);
  });

  test('should include frame data and delay', () => {
    exporter.captureFrame(canvas);

    const config = exporter.getGifEncoderConfig();

    expect(config.frames[0].dataUrl).toBeTruthy();
    expect(config.frames[0].delay).toBe(100);
  });

  test('should include quality setting', () => {
    const config = exporter.getGifEncoderConfig();

    expect(config.quality).toBe(10);
  });
});

describe('batchExport', () => {
  let exporter: ExportMedia;
  let canvases: HTMLCanvasElement[];

  beforeEach(() => {
    exporter = new ExportMedia();
    canvases = [
      document.createElement('canvas'),
      document.createElement('canvas'),
      document.createElement('canvas'),
    ];
    canvases.forEach((c) => {
      c.width = 50;
      c.height = 50;
    });
  });

  test('should export multiple canvases', () => {
    const results = exporter.batchExport(canvases);

    expect(results).toHaveLength(3);
    results.forEach((result) => {
      expect(result.dataUrl).toBeTruthy();
      expect(result.format).toBe('png');
    });
  });

  test('should use specified format', () => {
    const results = exporter.batchExport(canvases, 'jpeg');

    results.forEach((result) => {
      expect(result.format).toBe('jpeg');
    });
  });

  test('should handle empty array', () => {
    const results = exporter.batchExport([]);

    expect(results).toEqual([]);
  });
});

describe('createContactSheet', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 50;
    canvas.height = 50;
  });

  test('should create contact sheet from frames', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    const result = exporter.createContactSheet();

    expect(result.dataUrl).toBeTruthy();
    expect(result.format).toBe('png');
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  test('should use specified columns', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    const result = exporter.createContactSheet({ columns: 3 });

    expect(result.width).toBeGreaterThan(result.height);
  });

  test('should use custom padding', () => {
    exporter.captureFrame(canvas);
    exporter.captureFrame(canvas);

    const result1 = exporter.createContactSheet({ padding: 0 });
    const result2 = exporter.createContactSheet({ padding: 20 });

    expect(result2.width).toBeGreaterThan(result1.width);
  });

  test('should use custom background color', () => {
    exporter.captureFrame(canvas);

    const result = exporter.createContactSheet({ backgroundColor: '#ff0000' });

    expect(result.dataUrl).toBeTruthy();
  });

  test('should throw when no frames captured', () => {
    expect(() => {
      exporter.createContactSheet();
    }).toThrow('No frames captured');
  });
});

describe('configuration', () => {
  let exporter: ExportMedia;

  beforeEach(() => {
    exporter = new ExportMedia();
  });

  test('should return default configuration', () => {
    const config = exporter.getConfig();

    expect(config.format).toBe('png');
    expect(config.quality).toBe(0.92);
    expect(config.scale).toBe(1);
    expect(config.backgroundColor).toBe('#ffffff');
    expect(config.gifFrameDuration).toBe(100);
  });

  test('should update configuration', () => {
    exporter.setConfig({
      format: 'jpeg',
      quality: 0.75,
      scale: 2,
    });

    const config = exporter.getConfig();
    expect(config.format).toBe('jpeg');
    expect(config.quality).toBe(0.75);
    expect(config.scale).toBe(2);
  });

  test('should create copy with modified config', () => {
    const modified = exporter.withConfig({ format: 'jpeg', scale: 3 });
    const originalConfig = exporter.getConfig();
    const modifiedConfig = modified.getConfig();

    expect(originalConfig.format).toBe('png');
    expect(modifiedConfig.format).toBe('jpeg');
    expect(modifiedConfig.scale).toBe(3);
  });
});

describe('edge cases', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should handle empty canvas', () => {
    const result = exporter.exportToPng(canvas);

    expect(result.dataUrl).toBeTruthy();
  });

  test('should handle very small canvas', () => {
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = 1;
    smallCanvas.height = 1;

    const result = exporter.exportToPng(smallCanvas);

    expect(result.dataUrl).toBeTruthy();
    expect(result.width).toBe(1);
    expect(result.height).toBe(1);
  });

  test('should handle large scale factor', () => {
    const result = exporter.exportToPng(canvas, { scale: 10 });

    expect(result.width).toBe(1000);
    expect(result.height).toBe(1000);
  });

  test('should handle fractional scale', () => {
    const result = exporter.exportToPng(canvas, { scale: 0.5 });

    expect(result.width).toBe(50);
    expect(result.height).toBe(50);
  });
});

describe('frame sequence', () => {
  let exporter: ExportMedia;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    exporter = new ExportMedia();
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
  });

  test('should maintain frame order', () => {
    exporter.captureFrame(canvas, 'first');
    exporter.captureFrame(canvas, 'second');
    exporter.captureFrame(canvas, 'third');

    const frames = exporter.getFrames();

    expect(frames[0].id).toBe('first');
    expect(frames[1].id).toBe('second');
    expect(frames[2].id).toBe('third');
  });

  test('should increment frame counter', () => {
    const frame1 = exporter.captureFrame(canvas);
    const frame2 = exporter.captureFrame(canvas);
    const frame3 = exporter.captureFrame(canvas);

    expect(frame1.id).toBe('frame-0');
    expect(frame2.id).toBe('frame-1');
    expect(frame3.id).toBe('frame-2');
  });
});
