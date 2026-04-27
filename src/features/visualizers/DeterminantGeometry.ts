/**
 * Determinant Geometry - Visualizes determinant as area/volume
 *
 * Shows the geometric interpretation of the determinant as:
 * - 2D: Area of parallelogram formed by column vectors
 * - 3D: Volume of parallelepiped formed by column vectors
 *
 * The determinant represents the scaling factor of the linear transformation.
 */

import type { Mat2x2 } from '../../lib/math/types';

export interface DeterminantConfig {
  showArea: boolean;
  showVectors: boolean;
  showGrid: boolean;
  color: string;
  vectorColor: string;
  gridColor: string;
  opacity: number;
  showLabels: boolean;
  fontSize: number;
}

export interface Vector2D {
  x: number;
  y: number;
}

/**
 * Determinant geometry visualizer for 2x2 matrices.
 */
export class DeterminantGeometry2D {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private matrix: Mat2x2;
  private config: Required<DeterminantConfig>;

  constructor(canvas: HTMLCanvasElement, config?: Partial<DeterminantConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.matrix = { a: 1, b: 0, c: 0, d: 1 };

    this.config = {
      showArea: config?.showArea ?? true,
      showVectors: config?.showVectors ?? true,
      showGrid: config?.showGrid ?? true,
      color: config?.color ?? 'rgba(100, 149, 237, 0.5)',
      vectorColor: config?.vectorColor ?? '#333',
      gridColor: config?.gridColor ?? '#ddd',
      opacity: config?.opacity ?? 0.5,
      showLabels: config?.showLabels ?? true,
      fontSize: config?.fontSize ?? 14,
    };
  }

  /**
   * Set the matrix to visualize.
   */
  setMatrix(matrix: Mat2x2): void {
    this.matrix = matrix;
  }

  /**
   * Get the determinant value.
   */
  getDeterminant(): number {
    return this.matrix.a * this.matrix.d - this.matrix.b * this.matrix.c;
  }

  /**
   * Get the area of the parallelogram.
   */
  getArea(): number {
    return Math.abs(this.getDeterminant());
  }

  /**
   * Render the determinant geometry.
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

    // Draw parallelogram area
    if (this.config.showArea) {
      this.drawParallelogram(centerX, centerY, scale);
    }

    // Draw vectors
    if (this.config.showVectors) {
      this.drawVectors(centerX, centerY, scale);
    }
  }

  /**
   * Draw background grid.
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
   * Draw the parallelogram formed by column vectors.
   */
  private drawParallelogram(centerX: number, centerY: number, scale: number): void {
    // Column vectors
    const v1 = {
      x: this.matrix.a * scale,
      y: -this.matrix.c * scale, // Invert y for canvas coords
    };
    const v2 = {
      x: this.matrix.b * scale,
      y: -this.matrix.d * scale,
    };

    // Parallelogram vertices
    const origin = { x: centerX, y: centerY };
    const p1 = { x: centerX + v1.x, y: centerY + v1.y };
    const p2 = { x: centerX + v1.x + v2.x, y: centerY + v1.y + v2.y };
    const p3 = { x: centerX + v2.x, y: centerY + v2.y };

    this.ctx.beginPath();
    this.ctx.moveTo(origin.x, origin.y);
    this.ctx.lineTo(p1.x, p1.y);
    this.ctx.lineTo(p2.x, p2.y);
    this.ctx.lineTo(p3.x, p3.y);
    this.ctx.closePath();

    this.ctx.fillStyle = this.config.color;
    this.ctx.fill();
    this.ctx.strokeStyle = this.config.vectorColor;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  /**
   * Draw column vectors.
   */
  private drawVectors(centerX: number, centerY: number, scale: number): void {
    const v1 = {
      x: this.matrix.a * scale,
      y: -this.matrix.c * scale,
    };
    const v2 = {
      x: this.matrix.b * scale,
      y: -this.matrix.d * scale,
    };

    // Vector 1
    this.drawArrow(
      centerX,
      centerY,
      centerX + v1.x,
      centerY + v1.y,
      this.config.vectorColor
    );

    // Vector 2
    this.drawArrow(
      centerX,
      centerY,
      centerX + v2.x,
      centerY + v2.y,
      this.config.vectorColor
    );

    // Labels
    if (this.config.showLabels) {
      this.ctx.font = `${this.config.fontSize}px sans-serif`;
      this.ctx.fillStyle = this.config.vectorColor;
      this.ctx.fillText('v₁', centerX + v1.x + 10, centerY + v1.y);
      this.ctx.fillText('v₂', centerX + v2.x + 10, centerY + v2.y);
    }
  }

  /**
   * Draw an arrow from (x1, y1) to (x2, y2).
   */
  private drawArrow(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string
  ): void {
    const headLen = 10;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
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
   * Get configuration.
   */
  getConfig(): Required<DeterminantConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<DeterminantConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create determinant geometry instance.
 */
export function createDeterminantGeometry(
  canvas: HTMLCanvasElement,
  config?: Partial<DeterminantConfig>
): DeterminantGeometry2D {
  return new DeterminantGeometry2D(canvas, config);
}
