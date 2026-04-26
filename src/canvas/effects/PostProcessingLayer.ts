/**
 * Post-Processing Layer - Visual Effects
 *
 * Applies post-processing effects like bloom and chromatic aberration
 * to enhance the visual quality of the vector field visualization.
 */

export interface PostProcessingOptions {
  bloomEnabled?: boolean;
  bloomThreshold?: number; // Brightness threshold for bloom (0-1)
  bloomIntensity?: number; // Bloom strength
  bloomRadius?: number; // Bloom blur radius
  chromaticAberrationEnabled?: boolean;
  chromaticOffset?: number; // Chromatic aberration offset in pixels
  vignetteEnabled?: boolean;
  vignetteIntensity?: number;
}

export interface RenderTarget {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
}

/**
 * Post-processing effects layer.
 */
export class PostProcessingLayer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private options: Required<PostProcessingOptions>;
  private tempCanvas: HTMLCanvasElement | null = null;
  private tempCtx: CanvasRenderingContext2D | null = null;

  constructor(canvas: HTMLCanvasElement, options: PostProcessingOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    this.options = {
      bloomEnabled: options.bloomEnabled ?? false,
      bloomThreshold: options.bloomThreshold ?? 0.7,
      bloomIntensity: options.bloomIntensity ?? 0.5,
      bloomRadius: options.bloomRadius ?? 10,
      chromaticAberrationEnabled: options.chromaticAberrationEnabled ?? false,
      chromaticOffset: options.chromaticOffset ?? 2,
      vignetteEnabled: options.vignetteEnabled ?? false,
      vignetteIntensity: options.vignetteIntensity ?? 0.3,
    };
  }

  /**
   * Get or create temp canvas (lazy initialization).
   */
  private getTempCtx(): CanvasRenderingContext2D {
    if (!this.tempCanvas) {
      this.tempCanvas = document.createElement('canvas');
      this.tempCtx = this.tempCanvas.getContext('2d')!;
    }
    return this.tempCtx!;
  }

  /**
   * Ensure temp canvas matches target size.
   */
  private ensureTempCanvas(width: number, height: number): void {
    const ctx = this.getTempCtx();
    this.tempCanvas!.width = width;
    this.tempCanvas!.height = height;
  }

  /**
   * Apply all enabled post-processing effects.
   */
  apply(sourceCanvas?: HTMLCanvasElement): void {
    const target = sourceCanvas ?? this.canvas;
    this.ensureTempCanvas(target.width, target.height);

    // Copy source to temp
    this.tempCtx!.clearRect(0, 0, target.width, target.height);
    this.tempCtx!.drawImage(target, 0, 0);

    // Apply effects in order
    if (this.options.bloomEnabled) {
      this.applyBloom();
    }

    if (this.options.chromaticAberrationEnabled) {
      this.applyChromaticAberration();
    }

    if (this.options.vignetteEnabled) {
      this.applyVignette();
    }
  }

  /**
   * Apply bloom effect (glow on bright areas).
   */
  private applyBloom(): void {
    const { width, height } = this.canvas;
    const { bloomRadius, bloomIntensity } = this.options;

    // Create blur effect by stacking semi-transparent copies
    this.ctx.save();
    this.ctx.globalAlpha = bloomIntensity * 0.3;
    this.ctx.filter = `blur(${bloomRadius}px)`;

    // Draw blurred version
    this.ctx.drawImage(this.canvas, 0, 0);

    // Offset copies for additional glow
    const offsets = [
      { x: -1, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: -1 },
      { x: 0, y: 1 },
    ];

    for (const offset of offsets) {
      this.ctx.drawImage(
        this.canvas,
        offset.x,
        offset.y,
        width,
        height
      );
    }

    this.ctx.restore();
  }

  /**
   * Apply chromatic aberration (color channel separation).
   */
  private applyChromaticAberration(): void {
    const { width, height } = this.canvas;
    const offset = this.options.chromaticOffset;

    // Get image data
    const imageData = this.ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Create shifted copies for R and B channels
    const redShifted = new Uint8ClampedArray(data.length);
    const blueShifted = new Uint8ClampedArray(data.length);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;

        // Red channel shifted right
        const redX = Math.min(x + offset, width - 1);
        const redI = (y * width + redX) * 4;
        redShifted[i] = data[redI];
        redShifted[i + 1] = data[redI + 1];
        redShifted[i + 2] = data[redI + 2];
        redShifted[i + 3] = data[redI + 3];

        // Blue channel shifted left
        const blueX = Math.max(x - offset, 0);
        const blueI = (y * width + blueX) * 4;
        blueShifted[i] = data[blueI];
        blueShifted[i + 1] = data[blueI + 1];
        blueShifted[i + 2] = data[blueI + 2];
        blueShifted[i + 3] = data[blueI + 3];
      }
    }

    // Combine channels (use red for R, original for G, blue for B)
    for (let i = 0; i < data.length; i += 4) {
      data[i] = redShifted[i]; // R from shifted
      // G stays original
      data[i + 2] = blueShifted[i + 2]; // B from shifted
    }

    this.ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Apply vignette effect (darkened corners).
   */
  private applyVignette(): void {
    const { width, height } = this.canvas;
    const { vignetteIntensity } = this.options;

    const gradient = this.ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.3,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.7
    );

    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, `rgba(0, 0, 0, ${vignetteIntensity})`);

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);
  }

  /**
   * Render with all effects applied.
   */
  render(sourceCanvas?: HTMLCanvasElement): void {
    this.apply(sourceCanvas);
  }

  /**
   * Enable or disable bloom.
   */
  setBloomEnabled(enabled: boolean): void {
    this.options.bloomEnabled = enabled;
  }

  /**
   * Enable or disable chromatic aberration.
   */
  setChromaticAberrationEnabled(enabled: boolean): void {
    this.options.chromaticAberrationEnabled = enabled;
  }

  /**
   * Enable or disable vignette.
   */
  setVignetteEnabled(enabled: boolean): void {
    this.options.vignetteEnabled = enabled;
  }

  /**
   * Update all options.
   */
  setOptions(options: Partial<PostProcessingOptions>): void {
    this.options = { ...this.options, ...options };
  }

  /**
   * Get current options.
   */
  getOptions(): Required<PostProcessingOptions> {
    return { ...this.options };
  }

  /**
   * Resize internal buffers.
   */
  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    if (this.tempCanvas) {
      this.tempCanvas.width = width;
      this.tempCanvas.height = height;
    }
  }

  /**
   * Clear all effects.
   */
  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}

/**
 * Create post-processing layer instance.
 */
export function createPostProcessingLayer(
  canvas: HTMLCanvasElement,
  options?: PostProcessingOptions
): PostProcessingLayer {
  return new PostProcessingLayer(canvas, options);
}
