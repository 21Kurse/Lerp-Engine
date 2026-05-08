import { InfiniteViewport, CELL_SIZE, worldToCanvas } from './InfiniteViewport';
import { niceStep } from './niceStep';
import { formatGridLabel } from './formatGridLabel';

/**
 * Configuration for the LabelRenderer
 */
export interface LabelRendererConfig {
  canvas: HTMLCanvasElement;
  fontSize?: number;
  fontColor?: string;
  fontFamily?: string;
  labelPadding?: number;
  stickMargin?: number;
}

/**
 * Canvas2D overlay renderer for sticky axis labels
 * Renders numerical labels at grid line intersections
 */
export class LabelRenderer {
  private ctx: CanvasRenderingContext2D;
  private config: Required<LabelRendererConfig>;

  constructor(config: LabelRendererConfig) {
    this.config = {
      canvas: config.canvas,
      fontSize: config.fontSize ?? 12,
      fontColor: config.fontColor ?? '#9ca3af',
      fontFamily: config.fontFamily ?? 'monospace',
      labelPadding: config.labelPadding ?? 8,
      stickMargin: config.stickMargin ?? 40,
    };

    const ctx = config.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context not available');
    }
    this.ctx = ctx;
  }

  /**
   * Render axis labels for the current viewport
   * @param viewport - Current viewport state
   */
  public render(viewport: InfiniteViewport): void {
    const ctx = this.ctx;
    const { fontSize, fontColor, fontFamily, labelPadding, stickMargin } = this.config;

    // Clear canvas
    ctx.clearRect(0, 0, this.config.canvas.width, this.config.canvas.height);

    // Setup text style
    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.fillStyle = fontColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    // Calculate grid step based on scale
    const step = niceStep(viewport.scale, 100);
    const scaledStep = step * viewport.scale;

    // Calculate visible world range
    const startX = Math.floor((viewport.cellX * CELL_SIZE) / step) * step;
    const startY = Math.floor((viewport.cellY * CELL_SIZE) / step) * step;

    // Draw X-axis labels (bottom edge)
    this.drawXLabels(viewport, startX, step, scaledStep, labelPadding, stickMargin);

    // Draw Y-axis labels (left edge)
    this.drawYLabels(viewport, startY, step, scaledStep, labelPadding, stickMargin);
  }

  /**
   * Draw labels along the X axis
   */
  private drawXLabels(
    viewport: InfiniteViewport,
    startX: number,
    step: number,
    scaledStep: number,
    labelPadding: number,
    stickMargin: number
  ): void {
    const ctx = this.ctx;
    const { canvas } = this.config;
    const y = canvas.height - labelPadding - this.config.fontSize / 2;

    // Determine step skipping for labels to avoid overlap
    const labelStep = this.getLabelStep(scaledStep, ctx);

    let x = startX;
    let count = 0;
    const maxLabels = Math.ceil(canvas.width / (scaledStep / 4));

    while (
      count < maxLabels &&
      x < (viewport.cellX + 1) * CELL_SIZE + canvas.width / viewport.scale
    ) {
      if (count % labelStep === 0) {
        const canvasPos = worldToCanvas({ x, y: 0 }, viewport);

        // Check if within canvas bounds
        if (canvasPos.x >= 0 && canvasPos.x <= canvas.width) {
          const label = formatGridLabel(x);
          ctx.fillText(label, canvasPos.x, y);
        }
      }

      x += step;
      count++;
    }
  }

  /**
   * Draw labels along the Y axis
   */
  private drawYLabels(
    viewport: InfiniteViewport,
    startY: number,
    step: number,
    scaledStep: number,
    labelPadding: number,
    stickMargin: number
  ): void {
    const ctx = this.ctx;
    const { canvas } = this.config;
    const x = labelPadding + this.config.fontSize;

    // Determine step skipping for labels to avoid overlap
    const labelStep = this.getLabelStep(scaledStep, ctx);

    let y = startY;
    let count = 0;
    const maxLabels = Math.ceil(canvas.height / (scaledStep / 4));

    while (
      count < maxLabels &&
      y < (viewport.cellY + 1) * CELL_SIZE + canvas.height / viewport.scale
    ) {
      if (count % labelStep === 0) {
        const canvasPos = worldToCanvas({ x: 0, y }, viewport);

        // Check if within canvas bounds
        if (canvasPos.y >= 0 && canvasPos.y <= canvas.height) {
          const label = formatGridLabel(y);
          ctx.fillText(label, x, canvasPos.y);
        }
      }

      y += step;
      count++;
    }
  }

  /**
   * Determine how many grid steps to skip between labels
   * to avoid overlap based on label width and scaled step size
   */
  private getLabelStep(scaledStep: number, ctx: CanvasRenderingContext2D): number {
    // Estimate label width (conservative estimate)
    const sampleLabel = '1000000';
    ctx.font = this.config.fontFamily
      ? `${this.config.fontSize}px ${this.config.fontFamily}`
      : '12px monospace';
    const metrics = ctx.measureText(sampleLabel);
    const labelWidth = metrics.width;

    // Calculate minimum steps needed to avoid overlap
    const minSteps = Math.ceil((labelWidth + 8) / scaledStep);

    // Use 1-2-5 rounding for label density
    if (minSteps <= 1) {
      return 1;
    } else if (minSteps <= 2) {
      return 2;
    } else if (minSteps <= 5) {
      return 5;
    } else {
      return 10;
    }
  }

  /**
   * Update renderer configuration
   */
  public setConfig(config: Partial<LabelRendererConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get the canvas context
   */
  public getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }
}
