/**
 * Kernel/Image Visualizer - Null Space and Range Visualization
 *
 * For a matrix A:
 * - Kernel (Null Space): All vectors v where A·v = 0
 * - Image (Range): All possible outputs A·v for any input v
 *
 * For 2x2 matrices:
 * - If det ≠ 0: Kernel is {0}, Image is all of R²
 * - If det = 0: Kernel is a line through origin, Image is a line
 */

import type { Mat2x2 } from '../../lib/math/types';

export interface KernelConfig {
  showKernel: boolean;
  showImage: boolean;
  showGrid: boolean;
  showVectors: boolean;
  kernelColor: string;
  imageColor: string;
  gridColor: string;
  opacity: number;
  showLabels: boolean;
}

export interface KernelResult {
  hasKernel: boolean; // True if matrix is singular
  kernelVector: { x: number; y: number } | null; // Direction of kernel (if exists)
  imageVector: { x: number; y: number } | null; // Direction of image (if singular)
  determinant: number;
  rank: number; // 0, 1, or 2
}

/**
 * Kernel/Image visualizer for 2x2 matrices.
 */
export class KernelImage {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private matrix: Mat2x2;
  private config: Required<KernelConfig>;
  private result: KernelResult;

  constructor(canvas: HTMLCanvasElement, config?: Partial<KernelConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.matrix = { a: 1, b: 0, c: 0, d: 1 };

    this.config = {
      showKernel: config?.showKernel ?? true,
      showImage: config?.showImage ?? true,
      showGrid: config?.showGrid ?? true,
      showVectors: config?.showVectors ?? true,
      kernelColor: config?.kernelColor ?? '#e74c3c',
      imageColor: config?.imageColor ?? '#3498db',
      gridColor: config?.gridColor ?? '#ddd',
      opacity: config?.opacity ?? 0.6,
      showLabels: config?.showLabels ?? true,
    };

    this.result = this.computeKernelImage();
  }

  /**
   * Set the matrix and compute kernel/image.
   */
  setMatrix(matrix: Mat2x2): void {
    this.matrix = matrix;
    this.result = this.computeKernelImage();
  }

  /**
   * Get current kernel/image analysis.
   */
  getResult(): KernelResult {
    return { ...this.result };
  }

  /**
   * Compute kernel and image of the matrix.
   */
  private computeKernelImage(): KernelResult {
    const det = this.matrix.a * this.matrix.d - this.matrix.b * this.matrix.c;
    const { a, b, c, d } = this.matrix;

    // Check if matrix is zero
    const isZero = a === 0 && b === 0 && c === 0 && d === 0;
    if (isZero) {
      return {
        hasKernel: true,
        kernelVector: null, // All vectors map to zero
        imageVector: null,
        determinant: 0,
        rank: 0,
      };
    }

    // If determinant is non-zero, matrix is full rank
    if (Math.abs(det) > 1e-10) {
      return {
        hasKernel: false,
        kernelVector: null,
        imageVector: null,
        determinant: det,
        rank: 2,
      };
    }

    // Matrix is singular (rank 1)
    // Kernel: solve A·v = 0
    // For rank 1: [a b; c d]·[x; y] = [0; 0]
    // This gives: ax + by = 0 and cx + dy = 0
    // Both equations represent the same line through origin

    let kernelVector: { x: number; y: number } | null = null;
    let imageVector: { x: number; y: number } | null = null;

    if (Math.abs(a) > Math.abs(b)) {
      // Use first row: ax + by = 0 => x = -by/a
      // Kernel direction: (b, -a)
      const mag = Math.sqrt(b * b + a * a);
      kernelVector = { x: b / mag, y: -a / mag };
    } else if (Math.abs(b) > 1e-10) {
      // ax + by = 0 with b ≠ 0
      const mag = Math.sqrt(b * b + a * a);
      kernelVector = { x: b / mag, y: -a / mag };
    } else if (Math.abs(c) > Math.abs(d)) {
      // Use second row
      const mag = Math.sqrt(d * d + c * c);
      kernelVector = { x: d / mag, y: -c / mag };
    } else if (Math.abs(d) > 1e-10) {
      const mag = Math.sqrt(d * d + c * c);
      kernelVector = { x: d / mag, y: -c / mag };
    }

    // Image is the column space (span of columns)
    // For rank 1, both columns are parallel
    // Image direction is the first non-zero column
    const col1Mag = Math.sqrt(a * a + c * c);
    const col2Mag = Math.sqrt(b * b + d * d);

    if (col1Mag > 1e-10) {
      imageVector = { x: a / col1Mag, y: c / col1Mag };
    } else if (col2Mag > 1e-10) {
      imageVector = { x: b / col2Mag, y: d / col2Mag };
    }

    return {
      hasKernel: true,
      kernelVector,
      imageVector,
      determinant: 0,
      rank: 1,
    };
  }

  /**
   * Render the kernel/image visualization.
   */
  render(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) / 3;

    this.ctx.clearRect(0, 0, width, height);

    // Draw grid
    if (this.config.showGrid) {
      this.drawGrid(centerX, centerY, scale);
    }

    // Draw kernel (null space)
    if (this.config.showKernel && this.result.hasKernel && this.result.kernelVector) {
      this.drawKernelLine(centerX, centerY, scale);
    }

    // Draw image (range)
    if (this.config.showImage && this.result.imageVector) {
      this.drawImageLine(centerX, centerY, scale);
    }

    // Draw vectors
    if (this.config.showVectors) {
      this.drawTransformedVectors(centerX, centerY, scale);
    }

    // Draw info
    if (this.config.showLabels) {
      this.drawInfo(width, height);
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
  }

  /**
   * Draw kernel line (vectors that map to zero).
   */
  private drawKernelLine(centerX: number, centerY: number, scale: number): void {
    const { kernelVector } = this.result;
    if (!kernelVector) return;

    const length = Math.max(scale * 2, 200);
    const x = kernelVector.x * length;
    const y = kernelVector.y * length;

    this.ctx.strokeStyle = this.config.kernelColor;
    this.ctx.lineWidth = 3;
    this.ctx.globalAlpha = this.config.opacity;

    this.ctx.beginPath();
    this.ctx.moveTo(centerX - x, centerY - y);
    this.ctx.lineTo(centerX + x, centerY + y);
    this.ctx.stroke();

    // Arrowheads
    this.drawArrowhead(centerX + x, centerY + y, Math.atan2(y, x), this.config.kernelColor);
    this.drawArrowhead(centerX - x, centerY - y, Math.atan2(-y, -x), this.config.kernelColor);

    this.ctx.globalAlpha = 1;

    // Label
    if (this.config.showLabels) {
      this.ctx.fillStyle = this.config.kernelColor;
      this.ctx.font = '14px sans-serif';
      this.ctx.fillText('Kernel', centerX + x + 10, centerY + y);
    }
  }

  /**
   * Draw image line (range of transformation).
   */
  private drawImageLine(centerX: number, centerY: number, scale: number): void {
    const { imageVector } = this.result;
    if (!imageVector) return;

    const length = Math.max(scale * 2, 200);
    const x = imageVector.x * length;
    const y = imageVector.y * length;

    this.ctx.strokeStyle = this.config.imageColor;
    this.ctx.lineWidth = 3;
    this.ctx.globalAlpha = this.config.opacity;

    this.ctx.beginPath();
    this.ctx.moveTo(centerX - x, centerY - y);
    this.ctx.lineTo(centerX + x, centerY + y);
    this.ctx.stroke();

    // Arrowheads
    this.drawArrowhead(centerX + x, centerY + y, Math.atan2(y, x), this.config.imageColor);
    this.drawArrowhead(centerX - x, centerY - y, Math.atan2(-y, -x), this.config.imageColor);

    this.ctx.globalAlpha = 1;

    // Label
    if (this.config.showLabels) {
      this.ctx.fillStyle = this.config.imageColor;
      this.ctx.font = '14px sans-serif';
      this.ctx.fillText('Image', centerX + x + 10, centerY + y);
    }
  }

  /**
   * Draw arrowhead at position.
   */
  private drawArrowhead(x: number, y: number, angle: number, color: string): void {
    const headLen = 10;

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
   * Draw transformed basis vectors.
   */
  private drawTransformedVectors(centerX: number, centerY: number, scale: number): void {
    const { a, b, c, d } = this.matrix;

    // Transform i-hat (1, 0) -> (a, c)
    this.drawArrow(centerX, centerY, centerX + a * scale, centerY + c * scale, '#e74c3c');

    // Transform j-hat (0, 1) -> (b, d)
    this.drawArrow(centerX, centerY, centerX + b * scale, centerY + d * scale, '#3498db');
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
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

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
   * Draw rank/determinant info.
   */
  private drawInfo(width: number, height: number): void {
    const { rank, determinant, hasKernel } = this.result;

    this.ctx.font = '14px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = '#333';

    let info = `Rank: ${rank}`;
    info += ` | det: ${determinant.toFixed(3)}`;

    if (hasKernel) {
      info += ' | Singular';
    }

    this.ctx.fillText(info, 10, height - 10);
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<KernelConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<KernelConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create kernel/image visualizer instance.
 */
export function createKernelImage(
  canvas: HTMLCanvasElement,
  config?: Partial<KernelConfig>
): KernelImage {
  return new KernelImage(canvas, config);
}
