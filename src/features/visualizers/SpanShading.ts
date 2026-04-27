/**
 * Span Shading - Semi-transparent Plane Visualization
 *
 * Visualizes the span of vectors as a semi-transparent region.
 * For 2D vectors, shows the parallelogram spanned by two vectors.
 * The shaded region represents all linear combinations c₁v₁ + c₂v₂.
 */

import type { Vec2 } from '../../lib/math/types';

export interface SpanConfig {
  showVectors: boolean;
  showSpan: boolean;
  showGrid: boolean;
  vectorColor1: string;
  vectorColor2: string;
  spanColor: string;
  gridColor: string;
  spanOpacity: number;
  showLabels: boolean;
  fontSize: number;
}

export interface SpanResult {
  v1: Vec2;
  v2: Vec2;
  area: number;
  isLinearlyIndependent: boolean;
}

/**
 * Span shading visualizer for 2D vectors.
 */
export class SpanShading {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private v1: Vec2;
  private v2: Vec2;
  private config: Required<SpanConfig>;

  constructor(canvas: HTMLCanvasElement, config?: Partial<SpanConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.v1 = { x: 1, y: 0 };
    this.v2 = { x: 0, y: 1 };

    this.config = {
      showVectors: config?.showVectors ?? true,
      showSpan: config?.showSpan ?? true,
      showGrid: config?.showGrid ?? true,
      vectorColor1: config?.vectorColor1 ?? '#e74c3c',
      vectorColor2: config?.vectorColor2 ?? '#3498db',
      spanColor: config?.spanColor ?? '#9b59b6',
      gridColor: config?.gridColor ?? '#eee',
      spanOpacity: config?.spanOpacity ?? 0.3,
      showLabels: config?.showLabels ?? true,
      fontSize: config?.fontSize ?? 14,
    };
  }

  /**
   * Set the two spanning vectors.
   */
  setVectors(v1: Vec2, v2: Vec2): void {
    this.v1 = v1;
    this.v2 = v2;
  }

  /**
   * Get span information.
   */
  getResult(): SpanResult {
    const area = Math.abs(this.v1.x * this.v2.y - this.v1.y * this.v2.x);
    return {
      v1: this.v1,
      v2: this.v2,
      area,
      isLinearlyIndependent: area > 1e-10,
    };
  }

  /**
   * Render the span visualization.
   */
  render(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) / 4;

    this.ctx.clearRect(0, 0, width, height);

    // Draw grid
    if (this.config.showGrid) {
      this.drawGrid(centerX, centerY, scale);
    }

    // Draw span region
    if (this.config.showSpan) {
      this.drawSpanRegion(centerX, centerY, scale);
    }

    // Draw vectors
    if (this.config.showVectors) {
      this.drawVectors(centerX, centerY, scale);
    }

    // Draw info
    if (this.config.showLabels) {
      this.drawInfo(width, height, scale);
    }
  }

  /**
   * Draw grid.
   */
  private drawGrid(centerX: number, centerY: number, scale: number): void {
    const { width, height } = this.canvas;
    this.ctx.strokeStyle = this.config.gridColor;
    this.ctx.lineWidth = 1;

    // Vertical lines
    for (let x = centerX % scale; x < width; x += scale / 4) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    // Horizontal lines
    for (let y = centerY % scale; y < height; y += scale / 4) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    // Axes
    this.ctx.strokeStyle = '#ccc';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX - scale * 2, centerY);
    this.ctx.lineTo(centerX + scale * 2, centerY);
    this.ctx.moveTo(centerX, centerY - scale * 2);
    this.ctx.lineTo(centerX, centerY + scale * 2);
    this.ctx.stroke();
  }

  /**
   * Draw the parallelogram span region.
   */
  private drawSpanRegion(centerX: number, centerY: number, scale: number): void {
    const v1x = this.v1.x * scale;
    const v1y = this.v1.y * scale;
    const v2x = this.v2.x * scale;
    const v2y = this.v2.y * scale;

    // Parallelogram vertices
    const origin = { x: centerX, y: centerY };
    const p1 = { x: centerX + v1x, y: centerY + v1y };
    const p2 = { x: centerX + v1x + v2x, y: centerY + v1y + v2y };
    const p3 = { x: centerX + v2x, y: centerY + v2y };

    this.ctx.beginPath();
    this.ctx.moveTo(origin.x, origin.y);
    this.ctx.lineTo(p1.x, p1.y);
    this.ctx.lineTo(p2.x, p2.y);
    this.ctx.lineTo(p3.x, p3.y);
    this.ctx.closePath();

    this.ctx.fillStyle = this.hexToRgba(this.config.spanColor, this.config.spanOpacity);
    this.ctx.fill();

    this.ctx.strokeStyle = this.config.spanColor;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  /**
   * Draw the spanning vectors.
   */
  private drawVectors(centerX: number, centerY: number, scale: number): void {
    // Vector 1
    this.drawArrow(
      centerX,
      centerY,
      centerX + this.v1.x * scale,
      centerY + this.v1.y * scale,
      this.config.vectorColor1
    );

    // Vector 2
    this.drawArrow(
      centerX,
      centerY,
      centerX + this.v2.x * scale,
      centerY + this.v2.y * scale,
      this.config.vectorColor2
    );
  }

  /**
   * Draw arrow.
   */
  private drawArrow(x1: number, y1: number, x2: number, y2: number, color: string): void {
    const headLen = 10;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();

    // Arrowhead
    this.ctx.beginPath();
    this.ctx.moveTo(x2, y2);
    this.ctx.lineTo(
      x2 - headLen * Math.cos(angle - Math.PI / 6),
      y2 - headLen * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.lineTo(
      x2 - headLen * Math.cos(angle + Math.PI / 6),
      y2 - headLen * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.closePath();
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  /**
   * Draw info text.
   */
  private drawInfo(width: number, height: number, scale: number): void {
    const { area, isLinearlyIndependent } = this.getResult();

    this.ctx.font = `${this.config.fontSize}px sans-serif`;
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = '#333';

    const info = [
      `Span{v₁, v₂}`,
      `Area: ${area.toFixed(2)}`,
      isLinearlyIndependent ? 'Linearly Independent' : 'Linearly Dependent',
    ];

    for (let i = 0; i < info.length; i++) {
      this.ctx.fillText(info[i], 10, height - 10 - i * 20);
    }
  }

  /**
   * Convert hex to rgba.
   */
  private hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<SpanConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<SpanConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create span shading instance.
 */
export function createSpanShading(
  canvas: HTMLCanvasElement,
  config?: Partial<SpanConfig>
): SpanShading {
  return new SpanShading(canvas, config);
}
