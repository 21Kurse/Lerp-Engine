/**
 * ExportMedia - PNG/GIF Export for Linear Algebra Visualizations
 *
 * Provides media export functionality:
 * - PNG export from canvas
 * - JPEG export with quality settings
 * - GIF export from animation frames
 * - Custom resolution and scaling
 * - Frame capture for animations
 */

export interface ExportMediaConfig {
  /** Default image format */
  format: 'png' | 'jpeg' | 'webp';
  /** JPEG/WebP quality (0-1) */
  quality: number;
  /** Default scale factor for exports */
  scale: number;
  /** Background color for transparent formats */
  backgroundColor: string;
  /** GIF frame duration in ms */
  gifFrameDuration: number;
}

export interface FrameCapture {
  id: string;
  dataUrl: string;
  timestamp: number;
  width: number;
  height: number;
}

export interface MediaExportResult {
  dataUrl: string;
  format: string;
  width: number;
  height: number;
  size: number;
}

export interface GifExportResult {
  frames: FrameCapture[];
  duration: number;
  width: number;
  height: number;
}

/**
 * ExportMedia class for exporting canvas to media formats.
 */
export class ExportMedia {
  private config: Required<ExportMediaConfig>;
  private capturedFrames: FrameCapture[] = [];

  constructor(config?: Partial<ExportMediaConfig>) {
    this.config = {
      format: config?.format ?? 'png',
      quality: config?.quality ?? 0.92,
      scale: config?.scale ?? 1,
      backgroundColor: config?.backgroundColor ?? '#ffffff',
      gifFrameDuration: config?.gifFrameDuration ?? 100,
    };
  }

  /**
   * Export canvas to PNG data URL.
   */
  exportToPng(canvas: HTMLCanvasElement, options?: { scale?: number }): MediaExportResult {
    const scale = options?.scale ?? this.config.scale;
    const width = canvas.width * scale;
    const height = canvas.height * scale;

    // Create a temporary canvas for scaling
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d');

    if (ctx) {
      // Fill background
      ctx.fillStyle = this.config.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Scale and draw
      ctx.scale(scale, scale);
      ctx.drawImage(canvas, 0, 0);
    }

    const dataUrl = tempCanvas.toDataURL('image/png');

    return {
      dataUrl,
      format: 'png',
      width,
      height,
      size: this.calculateSize(dataUrl),
    };
  }

  /**
   * Export canvas to JPEG data URL.
   */
  exportToJpeg(
    canvas: HTMLCanvasElement,
    options?: { quality?: number; scale?: number }
  ): MediaExportResult {
    const scale = options?.scale ?? this.config.scale;
    const quality = options?.quality ?? this.config.quality;
    const width = canvas.width * scale;
    const height = canvas.height * scale;

    // Create a temporary canvas for scaling
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d');

    if (ctx) {
      // Fill background (JPEG doesn't support transparency)
      ctx.fillStyle = this.config.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Scale and draw
      ctx.scale(scale, scale);
      ctx.drawImage(canvas, 0, 0);
    }

    const dataUrl = tempCanvas.toDataURL('image/jpeg', quality);

    return {
      dataUrl,
      format: 'jpeg',
      width,
      height,
      size: this.calculateSize(dataUrl),
    };
  }

  /**
   * Export canvas to WebP data URL.
   */
  exportToWebp(
    canvas: HTMLCanvasElement,
    options?: { quality?: number; scale?: number }
  ): MediaExportResult {
    const scale = options?.scale ?? this.config.scale;
    const quality = options?.quality ?? this.config.quality;
    const width = canvas.width * scale;
    const height = canvas.height * scale;

    // Create a temporary canvas for scaling
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d');

    if (ctx) {
      // Fill background
      ctx.fillStyle = this.config.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Scale and draw
      ctx.scale(scale, scale);
      ctx.drawImage(canvas, 0, 0);
    }

    const dataUrl = tempCanvas.toDataURL('image/webp', quality);

    return {
      dataUrl,
      format: 'webp',
      width,
      height,
      size: this.calculateSize(dataUrl),
    };
  }

  /**
   * Export canvas to configured format.
   */
  export(
    canvas: HTMLCanvasElement,
    format?: 'png' | 'jpeg' | 'webp',
    options?: { scale?: number }
  ): MediaExportResult {
    const targetFormat = format ?? this.config.format;

    switch (targetFormat) {
      case 'jpeg':
        return this.exportToJpeg(canvas, options);
      case 'webp':
        return this.exportToWebp(canvas, options);
      case 'png':
      default:
        return this.exportToPng(canvas, options);
    }
  }

  /**
   * Capture a frame from canvas.
   */
  captureFrame(canvas: HTMLCanvasElement, id?: string): FrameCapture {
    const frameId = id ?? `frame-${this.capturedFrames.length}`;
    const dataUrl = canvas.toDataURL(this.getMimeType());
    const width = canvas.width;
    const height = canvas.height;

    const frame: FrameCapture = {
      id: frameId,
      dataUrl,
      timestamp: Date.now(),
      width,
      height,
    };

    this.capturedFrames.push(frame);
    return frame;
  }

  /**
   * Clear captured frames.
   */
  clearFrames(): void {
    this.capturedFrames = [];
  }

  /**
   * Get captured frames.
   */
  getFrames(): FrameCapture[] {
    return [...this.capturedFrames];
  }

  /**
   * Get number of captured frames.
   */
  getFrameCount(): number {
    return this.capturedFrames.length;
  }

  /**
   * Export captured frames as individual images.
   */
  exportFrames(format: 'png' | 'jpeg' | 'webp' = 'png'): MediaExportResult[] {
    return this.capturedFrames.map((frame) => ({
      dataUrl: frame.dataUrl,
      format,
      width: frame.width,
      height: frame.height,
      size: this.calculateSize(frame.dataUrl),
    }));
  }

  /**
   * Download media file.
   */
  download(result: MediaExportResult, filename: string): void {
    const link = document.createElement('a');
    link.href = result.dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Download multiple frames as a zip (for animations).
   * Note: This returns frame data that would need external GIF encoding.
   */
  downloadFramesAsSequence(filenamePrefix: string, format: 'png' | 'jpeg' = 'png'): void {
    this.capturedFrames.forEach((frame, index) => {
      const paddedIndex = String(index).padStart(4, '0');
      const link = document.createElement('a');
      link.href = frame.dataUrl;
      link.download = `${filenamePrefix}_${paddedIndex}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  }

  /**
   * Get GIF export info (frames metadata).
   * Note: Actual GIF encoding requires external library like gif.js or gifencoder.
   */
  getGifInfo(): GifExportResult & { totalDuration: number } {
    const totalDuration = this.capturedFrames.length * this.config.gifFrameDuration;
    const width = this.capturedFrames[0]?.width ?? 0;
    const height = this.capturedFrames[0]?.height ?? 0;

    return {
      frames: this.capturedFrames,
      duration: this.config.gifFrameDuration,
      width,
      height,
      totalDuration,
    };
  }

  /**
   * Generate GIF encoder instructions.
   * Returns configuration needed for external GIF encoding libraries.
   */
  getGifEncoderConfig(): {
    frames: { dataUrl: string; delay: number }[];
    width: number;
    height: number;
    quality?: number;
    workerScript?: string;
  } {
    const width = this.capturedFrames[0]?.width ?? 0;
    const height = this.capturedFrames[0]?.height ?? 0;

    return {
      frames: this.capturedFrames.map((frame) => ({
        dataUrl: frame.dataUrl,
        delay: this.config.gifFrameDuration,
      })),
      width,
      height,
      quality: 10, // Default quality for gif.js
    };
  }

  /**
   * Batch export multiple canvases.
   */
  batchExport(
    canvases: HTMLCanvasElement[],
    format?: 'png' | 'jpeg' | 'webp'
  ): MediaExportResult[] {
    return canvases.map((canvas) => this.export(canvas, format));
  }

  /**
   * Create a contact sheet from captured frames.
   */
  createContactSheet(options?: {
    columns?: number;
    backgroundColor?: string;
    padding?: number;
  }): MediaExportResult {
    if (this.capturedFrames.length === 0) {
      throw new Error('No frames captured');
    }

    const columns = options?.columns ?? Math.ceil(Math.sqrt(this.capturedFrames.length));
    const padding = options?.padding ?? 10;
    const backgroundColor = options?.backgroundColor ?? this.config.backgroundColor;

    // Calculate dimensions
    const frameWidth = this.capturedFrames[0].width;
    const frameHeight = this.capturedFrames[0].height;
    const rows = Math.ceil(this.capturedFrames.length / columns);

    const sheetWidth = columns * (frameWidth + padding) - padding;
    const sheetHeight = rows * (frameHeight + padding) - padding;

    // Create contact sheet canvas
    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = sheetWidth;
    sheetCanvas.height = sheetHeight;
    const ctx = sheetCanvas.getContext('2d');

    if (ctx) {
      // Fill background
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, sheetWidth, sheetHeight);

      // Draw each frame
      this.capturedFrames.forEach((frame, index) => {
        const col = index % columns;
        const row = Math.floor(index / columns);
        const x = col * (frameWidth + padding);
        const y = row * (frameHeight + padding);

        const img = new Image();
        img.src = frame.dataUrl;
        ctx.drawImage(img, x, y);
      });
    }

    // Export the contact sheet
    const dataUrl = sheetCanvas.toDataURL('image/png');

    return {
      dataUrl,
      format: 'png',
      width: sheetWidth,
      height: sheetHeight,
      size: this.calculateSize(dataUrl),
    };
  }

  /**
   * Get current configuration.
   */
  getConfig(): Required<ExportMediaConfig> {
    return { ...this.config };
  }

  /**
   * Update configuration.
   */
  setConfig(config: Partial<ExportMediaConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Create a copy with modified configuration.
   */
  withConfig(config: Partial<ExportMediaConfig>): ExportMedia {
    return new ExportMedia({ ...this.config, ...config });
  }

  // ==================== Helper Methods ====================

  /**
   * Get MIME type for current format.
   */
  private getMimeType(): string {
    switch (this.config.format) {
      case 'jpeg':
        return 'image/jpeg';
      case 'webp':
        return 'image/webp';
      case 'png':
      default:
        return 'image/png';
    }
  }

  /**
   * Calculate approximate size in bytes from data URL.
   */
  private calculateSize(dataUrl: string): number {
    // Remove data URL prefix
    const base64 = dataUrl.split(',')[1] ?? '';
    // Calculate approximate byte size
    return Math.round((base64.length * 3) / 4);
  }
}

/**
 * Create ExportMedia instance.
 */
export function createExportMedia(config?: Partial<ExportMediaConfig>): ExportMedia {
  return new ExportMedia(config);
}
