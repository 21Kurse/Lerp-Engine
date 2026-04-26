/**
 * Adaptive Grid - Zoom-Responsive Grid Subdivisions
 *
 * Renders a coordinate grid that adapts its subdivision density
 * based on zoom level, maintaining visual clarity at all scales.
 */

export interface GridConfig {
  baseSpacing: number; // Base grid spacing in pixels
  minSpacing: number; // Minimum spacing between grid lines
  maxSpacing: number; // Maximum spacing between grid lines
  subdivisions: number; // Number of subdivisions per cell
  color: string; // Grid line color
  minorColor: string; // Minor grid line color
  backgroundColor: string; // Background color
  showAxes: boolean; // Show x and y axes
  axisColor: string; // Axis line color
  showLabels: boolean; // Show coordinate labels
  fontSize: number; // Label font size
}

export interface GridState {
  zoom: number;
  offsetX: number;
  offsetY: number;
  visibleRange: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

/**
 * Adaptive grid layer for coordinate system visualization.
 */
export class AdaptiveGrid {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: Required<GridConfig>;
  private state: GridState;
  private currentSpacing: number;

  constructor(canvas: HTMLCanvasElement, config: GridConfig = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    this.config = {
      baseSpacing: config.baseSpacing ?? 100,
      minSpacing: config.minSpacing ?? 20,
      maxSpacing: config.maxSpacing ?? 500,
      subdivisions: config.subdivisions ?? 4,
      color: config.color ?? '#cccccc',
      minorColor: config.minorColor ?? '#e0e0e0',
      backgroundColor: config.backgroundColor ?? '#ffffff',
      showAxes: config.showAxes ?? true,
      axisColor: config.axisColor ?? '#333333',
      showLabels: config.showLabels ?? true,
      fontSize: config.fontSize ?? 12,
    };

    this.state = {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      visibleRange: {
        minX: 0,
        maxX: 0,
        minY: 0,
        maxY: 0,
      },
    };

    this.currentSpacing = this.config.baseSpacing;
    this.updateVisibleRange();
  }

  /**
   * Update zoom level and adjust grid accordingly.
   */
  setZoom(zoom: number): void {
    this.state.zoom = Math.max(0.1, zoom);
    this.updateVisibleRange();
  }

  /**
   * Update pan offset.
   */
  setOffset(x: number, y: number): void {
    this.state.offsetX = x;
    this.state.offsetY = y;
    this.updateVisibleRange();
  }

  /**
   * Get current zoom level.
   */
  getZoom(): number {
    return this.state.zoom;
  }

  /**
   * Update visible range based on current state.
   */
  private updateVisibleRange(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;

    // Calculate visible coordinate range
    const halfWidth = (width / 2) / this.state.zoom;
    const halfHeight = (height / 2) / this.state.zoom;

    this.state.visibleRange = {
      minX: -halfWidth - this.state.offsetX,
      maxX: halfWidth - this.state.offsetX,
      minY: -halfHeight - this.state.offsetY,
      maxY: halfHeight - this.state.offsetY,
    };
  }

  /**
   * Calculate optimal grid spacing based on zoom.
   */
  private calculateSpacing(): number {
    const baseSpacing = this.config.baseSpacing / this.state.zoom;

    // Find power of 10 that keeps spacing in readable range
    const logSpacing = Math.log10(baseSpacing);
    const magnitude = Math.pow(10, Math.floor(logSpacing));

    // Choose between 1, 2, or 5 times magnitude
    const normalized = baseSpacing / magnitude;
    let factor = 1;
    if (normalized > 5) factor = 5;
    else if (normalized > 2) factor = 2;

    const spacing = factor * magnitude;

    // Clamp to min/max
    return Math.max(this.config.minSpacing, Math.min(this.config.maxSpacing, spacing));
  }

  /**
   * Render the adaptive grid.
   */
  render(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Background
    this.ctx.fillStyle = this.config.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Calculate current spacing
    this.currentSpacing = this.calculateSpacing();

    // Draw grid
    this.drawGrid();

    // Draw axes
    if (this.config.showAxes) {
      this.drawAxes();
    }

    // Draw labels
    if (this.config.showLabels) {
      this.drawLabels();
    }
  }

  /**
   * Draw grid lines.
   */
  private drawGrid(): void {
    const { width, height } = this.canvas;
    const { offsetX, offsetY, zoom } = this.state;
    const centerX = width / 2;
    const centerY = height / 2;

    const spacing = this.currentSpacing * zoom;

    // Calculate starting offset for grid
    const startX = (centerX + offsetX) % spacing;
    const startY = (centerY + offsetY) % spacing;

    // Vertical lines
    this.ctx.strokeStyle = this.config.minorColor;
    this.ctx.lineWidth = 1;

    for (let x = startX - spacing; x < width + spacing; x += spacing) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    // Horizontal lines
    for (let y = startY - spacing; y < height + spacing; y += spacing) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    // Major grid lines (every N subdivisions)
    const majorSpacing = spacing * this.config.subdivisions;
    const majorStartX = (centerX + offsetX) % majorSpacing;
    const majorStartY = (centerY + offsetY) % majorSpacing;

    this.ctx.strokeStyle = this.config.color;
    this.ctx.lineWidth = 1.5;

    // Major vertical lines
    for (let x = majorStartX - majorSpacing; x < width + majorSpacing; x += majorSpacing) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    // Major horizontal lines
    for (let y = majorStartY - majorSpacing; y < height + majorSpacing; y += majorSpacing) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }
  }

  /**
   * Draw x and y axes.
   */
  private drawAxes(): void {
    const { width, height } = this.canvas;
    const { offsetX, offsetY, zoom } = this.state;
    const centerX = width / 2;
    const centerY = height / 2;

    const originX = centerX + offsetX;
    const originY = centerY + offsetY;

    this.ctx.strokeStyle = this.config.axisColor;
    this.ctx.lineWidth = 2;

    // X-axis
    this.ctx.beginPath();
    this.ctx.moveTo(0, originY);
    this.ctx.lineTo(width, originY);
    this.ctx.stroke();

    // Y-axis
    this.ctx.beginPath();
    this.ctx.moveTo(originX, 0);
    this.ctx.lineTo(originX, height);
    this.ctx.stroke();

    // Arrow heads
    this.drawArrowHead(width - 5, originY, 0);
    this.drawArrowHead(originX, 5, Math.PI);
  }

  /**
   * Draw arrow head for axes.
   */
  private drawArrowHead(x: number, y: number, angle: number): void {
    const arrowSize = 8;
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(
      x - arrowSize * Math.cos(angle - Math.PI / 6),
      y - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.lineTo(
      x - arrowSize * Math.cos(angle + Math.PI / 6),
      y - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.closePath();
    this.ctx.fillStyle = this.config.axisColor;
    this.ctx.fill();
  }

  /**
   * Draw coordinate labels.
   */
  private drawLabels(): void {
    const { width, height } = this.canvas;
    const { offsetX, offsetY, zoom } = this.state;
    const centerX = width / 2;
    const centerY = height / 2;

    const spacing = this.currentSpacing * zoom;
    const majorSpacing = spacing * this.config.subdivisions;

    this.ctx.fillStyle = this.config.axisColor;
    this.ctx.font = `${this.config.fontSize}px sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';

    // X-axis labels
    const originY = centerY + offsetY;
    for (let x = (centerX + offsetX) % majorSpacing; x < width; x += majorSpacing) {
      const value = ((x - centerX - offsetX) / zoom).toFixed(1);
      this.ctx.fillText(value, x, originY + 5);
    }

    // Y-axis labels
    const originX = centerX + offsetX;
    this.ctx.textAlign = 'right';
    this.ctx.textBaseline = 'middle';
    for (let y = (centerY + offsetY) % majorSpacing; y < height; y += majorSpacing) {
      const value = ((centerY - y + offsetY) / zoom).toFixed(1);
      this.ctx.fillText(value, originX - 5, y);
    }
  }

  /**
   * Get current grid state.
   */
  getState(): GridState {
    return { ...this.state };
  }

  /**
   * Get current spacing.
   */
  getCurrentSpacing(): number {
    return this.currentSpacing;
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<GridConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Resize canvas.
   */
  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.updateVisibleRange();
  }
}

/**
 * Create adaptive grid instance.
 */
export function createAdaptiveGrid(
  canvas: HTMLCanvasElement,
  config?: GridConfig
): AdaptiveGrid {
  return new AdaptiveGrid(canvas, config);
}
