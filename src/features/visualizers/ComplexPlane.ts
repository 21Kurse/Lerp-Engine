/**
 * Complex Plane - Argand Plane Visualization
 *
 * Visualizes complex numbers on the Argand plane (complex plane):
 * - Real axis (horizontal)
 * - Imaginary axis (vertical)
 * - Complex numbers as points/vectors
 * - Operations like multiplication, division, powers
 */

import type { Complex } from '../../lib/math/complex';
import { add, multiply, divide, magnitude, argument, toPolar } from '../../lib/math/complex';

export interface ComplexConfig {
  showAxes: boolean;
  showGrid: boolean;
  showLabels: boolean;
  showPhase: boolean;
  pointColor: string;
  axisColor: string;
  gridColor: string;
  phaseColor: string;
  opacity: number;
  fontSize: number;
}

export interface ComplexPoint {
  real: number;
  imag: number;
  label?: string;
}

export interface ComplexResult {
  point: ComplexPoint;
  magnitude: number;
  phase: number;
  polar: { r: number; theta: number };
}

/**
 * Complex plane visualizer.
 */
export class ComplexPlane {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private points: ComplexPoint[];
  private config: Required<ComplexConfig>;

  constructor(canvas: HTMLCanvasElement, config?: Partial<ComplexConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.points = [];

    this.config = {
      showAxes: config?.showAxes ?? true,
      showGrid: config?.showGrid ?? true,
      showLabels: config?.showLabels ?? true,
      showPhase: config?.showPhase ?? true,
      pointColor: config?.pointColor ?? '#e74c3c',
      axisColor: config?.axisColor ?? '#333',
      gridColor: config?.gridColor ?? '#eee',
      phaseColor: config?.phaseColor ?? '#9b59b6',
      opacity: config?.opacity ?? 0.7,
      fontSize: config?.fontSize ?? 14,
    };
  }

  /**
   * Add a complex point.
   */
  addPoint(real: number, imag: number, label?: string): void {
    this.points.push({ real, imag, label });
  }

  /**
   * Clear all points.
   */
  clearPoints(): void {
    this.points = [];
  }

  /**
   * Set points from complex numbers.
   */
  setPoints(points: ComplexPoint[]): void {
    this.points = points;
  }

  /**
   * Get complex result for a point.
   */
  getPointResult(index: number): ComplexResult | null {
    if (index < 0 || index >= this.points.length) return null;
    const point = this.points[index];
    const mag = Math.sqrt(point.real * point.real + point.imag * point.imag);
    const theta = Math.atan2(point.imag, point.real);

    return {
      point,
      magnitude: mag,
      phase: theta,
      polar: { r: mag, theta },
    };
  }

  /**
   * Render the complex plane.
   */
  render(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) / 6;

    this.ctx.clearRect(0, 0, width, height);

    // Draw grid
    if (this.config.showGrid) {
      this.drawGrid(centerX, centerY, scale);
    }

    // Draw axes
    if (this.config.showAxes) {
      this.drawAxes(centerX, centerY, scale);
    }

    // Draw points
    for (let i = 0; i < this.points.length; i++) {
      this.drawPoint(centerX, centerY, scale, this.points[i], i);
    }

    // Draw labels
    if (this.config.showLabels) {
      this.drawLabels(width, height);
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
    for (let x = centerX % scale; x < width; x += scale) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    // Horizontal lines
    for (let y = centerY % scale; y < height; y += scale) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }
  }

  /**
   * Draw axes.
   */
  private drawAxes(centerX: number, centerY: number, scale: number): void {
    this.ctx.strokeStyle = this.config.axisColor;
    this.ctx.lineWidth = 2;

    // Real axis (horizontal)
    this.ctx.beginPath();
    this.ctx.moveTo(centerX - scale * 3, centerY);
    this.ctx.lineTo(centerX + scale * 3, centerY);
    this.ctx.stroke();

    // Imaginary axis (vertical)
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY - scale * 3);
    this.ctx.lineTo(centerX, centerY + scale * 3);
    this.ctx.stroke();

    // Axis labels
    this.ctx.font = `${this.config.fontSize}px sans-serif`;
    this.ctx.fillStyle = this.config.axisColor;
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Re', centerX + scale * 2.8, centerY + 20);
    this.ctx.fillText('Im', centerX - 20, centerY - scale * 2.8);

    // Arrow heads
    this.drawArrowhead(
      centerX + scale * 3,
      centerY,
      0,
      this.config.axisColor
    );
    this.drawArrowhead(
      centerX,
      centerY - scale * 3,
      -Math.PI / 2,
      this.config.axisColor
    );
  }

  /**
   * Draw a complex point.
   */
  private drawPoint(
    centerX: number,
    centerY: number,
    scale: number,
    point: ComplexPoint,
    index: number
  ): void {
    const x = centerX + point.real * scale;
    const y = centerY + point.imag * scale;

    // Draw vector from origin
    this.ctx.globalAlpha = this.config.opacity;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.lineTo(x, y);
    this.ctx.strokeStyle = this.config.pointColor;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // Draw point
    this.ctx.beginPath();
    this.ctx.arc(x, y, 6, 0, Math.PI * 2);
    this.ctx.fillStyle = this.config.pointColor;
    this.ctx.fill();

    // Draw phase angle
    if (this.config.showPhase) {
      this.drawPhaseArc(centerX, centerY, scale, point);
    }

    this.ctx.globalAlpha = 1;

    // Label
    if (point.label || this.config.showLabels) {
      this.ctx.fillStyle = this.config.pointColor;
      this.ctx.font = `${this.config.fontSize}px sans-serif`;
      this.ctx.textAlign = 'left';
      const label = point.label || `${point.real > 0 ? '' : ''}${point.real}${point.imag >= 0 ? '+' : ''}${point.imag}i`;
      this.ctx.fillText(label, x + 10, y);
    }
  }

  /**
   * Draw phase angle arc.
   */
  private drawPhaseArc(
    centerX: number,
    centerY: number,
    scale: number,
    point: ComplexPoint
  ): void {
    const angle = Math.atan2(point.imag, point.real);
    const radius = 20;

    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, angle, angle < 0);
    this.ctx.strokeStyle = this.config.phaseColor;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // Phase label
    this.ctx.fillStyle = this.config.phaseColor;
    this.ctx.font = `${this.config.fontSize - 2}px sans-serif`;
    this.ctx.textAlign = 'center';
    const labelX = centerX + radius * 1.3 * Math.cos(angle / 2);
    const labelY = centerY + radius * 1.3 * Math.sin(angle / 2);
    this.ctx.fillText('θ', labelX, labelY);
  }

  /**
   * Draw arrowhead.
   */
  private drawArrowhead(
    x: number,
    y: number,
    angle: number,
    color: string
  ): void {
    const headLen = 8;

    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(
      x - headLen * Math.cos(angle - Math.PI / 6),
      y - headLen * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.lineTo(
      x - headLen * Math.cos(angle + Math.PI / 6),
      y - headLen * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.closePath();
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  /**
   * Draw axis labels.
   */
  private drawLabels(width: number, height: number): void {
    // Info at bottom
    this.ctx.font = `${this.config.fontSize - 2}px sans-serif`;
    this.ctx.fillStyle = '#666';
    this.ctx.textAlign = 'right';
    this.ctx.fillText(
      `${this.points.length} point(s)`,
      width - 10,
      height - 10
    );
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<ComplexConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<ComplexConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create complex plane instance.
 */
export function createComplexPlane(
  canvas: HTMLCanvasElement,
  config?: Partial<ComplexConfig>
): ComplexPlane {
  return new ComplexPlane(canvas, config);
}
