/**
 * Projection Snapper - Orthogonal Projection Visualizer
 *
 * Visualizes the orthogonal projection of a vector onto another vector or line.
 * Shows the projection, the residual (error), and the orthogonality relationship.
 *
 * For a vector v projected onto vector u:
 * proj_u(v) = (v·u / ||u||²) * u
 * residual = v - proj_u(v)
 */

import type { Vec2 } from '../../lib/math/types';

export interface ProjectionConfig {
  showProjection: boolean;
  showResidual: boolean;
  showRightAngle: boolean;
  showGrid: boolean;
  showLabels: boolean;
  vectorColor: string;
  projectionColor: string;
  residualColor: string;
  gridColor: string;
  opacity: number;
}

export interface ProjectionResult {
  original: Vec2;
  onto: Vec2;
  projection: Vec2;
  residual: Vec2;
  scalar: number; // Projection scalar (v·u / ||u||²)
  isOrthogonal: boolean; // Whether residual is orthogonal to projection
}

/**
 * Orthogonal projection visualizer.
 */
export class ProjectionSnapper {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private original: Vec2;
  private onto: Vec2;
  private config: Required<ProjectionConfig>;

  constructor(canvas: HTMLCanvasElement, config?: Partial<ProjectionConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.original = { x: 2, y: 1 };
    this.onto = { x: 1, y: 0 };

    this.config = {
      showProjection: config?.showProjection ?? true,
      showResidual: config?.showResidual ?? true,
      showRightAngle: config?.showRightAngle ?? true,
      showGrid: config?.showGrid ?? true,
      showLabels: config?.showLabels ?? true,
      vectorColor: config?.vectorColor ?? '#3498db',
      projectionColor: config?.projectionColor ?? '#e74c3c',
      residualColor: config?.residualColor ?? '#2ecc71',
      gridColor: config?.gridColor ?? '#eee',
      opacity: config?.opacity ?? 0.7,
    };
  }

  /**
   * Set the vectors.
   */
  setVectors(original: Vec2, onto: Vec2): void {
    this.original = original;
    this.onto = onto;
  }

  /**
   * Get projection result.
   */
  getResult(): ProjectionResult {
    const projection = this.computeProjection();
    const residual = {
      x: this.original.x - projection.x,
      y: this.original.y - projection.y,
    };

    // Scalar projection coefficient
    const dot = this.original.x * this.onto.x + this.original.y * this.onto.y;
    const magSq = this.onto.x * this.onto.x + this.onto.y * this.onto.y;
    const scalar = magSq > 1e-10 ? dot / magSq : 0;

    // Check orthogonality: residual · projection should be ~0
    const isOrthogonal = Math.abs(residual.x * projection.x + residual.y * projection.y) < 1e-6;

    return {
      original: this.original,
      onto: this.onto,
      projection,
      residual,
      scalar,
      isOrthogonal,
    };
  }

  /**
   * Compute projection of original onto onto.
   */
  private computeProjection(): Vec2 {
    const dot = this.original.x * this.onto.x + this.original.y * this.onto.y;
    const magSq = this.onto.x * this.onto.x + this.onto.y * this.onto.y;

    if (magSq < 1e-10) {
      return { x: 0, y: 0 };
    }

    const scalar = dot / magSq;
    return {
      x: scalar * this.onto.x,
      y: scalar * this.onto.y,
    };
  }

  /**
   * Render the projection visualization.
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

    const result = this.getResult();

    // Draw projection line (the line we're projecting onto)
    this.drawOntoLine(centerX, centerY, scale);

    // Draw residual (error vector)
    if (this.config.showResidual) {
      this.drawResidual(centerX, centerY, scale, result);
    }

    // Draw projection vector
    if (this.config.showProjection) {
      this.drawProjection(centerX, centerY, scale, result);
    }

    // Draw original vector
    this.drawOriginal(centerX, centerY, scale);

    // Draw right angle marker
    if (this.config.showRightAngle && this.config.showResidual) {
      this.drawRightAngle(centerX, centerY, scale, result);
    }

    // Draw info
    if (this.config.showLabels) {
      this.drawInfo(width, height, result);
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
   * Draw the line we're projecting onto.
   */
  private drawOntoLine(centerX: number, centerY: number, scale: number): void {
    const length = scale * 3;
    const angle = Math.atan2(this.onto.y, this.onto.x);

    this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);

    this.ctx.beginPath();
    this.ctx.moveTo(
      centerX - length * Math.cos(angle),
      centerY - length * Math.sin(angle)
    );
    this.ctx.lineTo(
      centerX + length * Math.cos(angle),
      centerY + length * Math.sin(angle)
    );
    this.ctx.stroke();

    this.ctx.setLineDash([]);
  }

  /**
   * Draw original vector.
   */
  private drawOriginal(centerX: number, centerY: number, scale: number): void {
    const endX = centerX + this.original.x * scale;
    const endY = centerY + this.original.y * scale;

    this.ctx.globalAlpha = this.config.opacity;
    this.drawArrow(centerX, centerY, endX, endY, this.config.vectorColor, 3);
    this.ctx.globalAlpha = 1;

    // Label
    if (this.config.showLabels) {
      this.ctx.fillStyle = this.config.vectorColor;
      this.ctx.font = '14px sans-serif';
      this.ctx.fillText('v', endX + 10, endY);
    }
  }

  /**
   * Draw projection vector.
   */
  private drawProjection(
    centerX: number,
    centerY: number,
    scale: number,
    result: ProjectionResult
  ): void {
    const endX = centerX + result.projection.x * scale;
    const endY = centerY + result.projection.y * scale;

    this.ctx.globalAlpha = this.config.opacity;
    this.drawArrow(centerX, centerY, endX, endY, this.config.projectionColor, 3);
    this.ctx.globalAlpha = 1;

    // Label
    if (this.config.showLabels) {
      this.ctx.fillStyle = this.config.projectionColor;
      this.ctx.font = '14px sans-serif';
      this.ctx.fillText('proj', endX + 10, endY + 20);
    }
  }

  /**
   * Draw residual vector.
   */
  private drawResidual(
    centerX: number,
    centerY: number,
    scale: number,
    result: ProjectionResult
  ): void {
    const startX = centerX + result.projection.x * scale;
    const startY = centerY + result.projection.y * scale;
    const endX = centerX + this.original.x * scale;
    const endY = centerY + this.original.y * scale;

    this.ctx.globalAlpha = this.config.opacity;
    this.drawArrow(startX, startY, endX, endY, this.config.residualColor, 2, true);
    this.ctx.globalAlpha = 1;

    // Label
    if (this.config.showLabels) {
      this.ctx.fillStyle = this.config.residualColor;
      this.ctx.font = '14px sans-serif';
      this.ctx.fillText('r', (endX + startX) / 2 + 10, (endY + startY) / 2);
    }
  }

  /**
   * Draw right angle marker.
   */
  private drawRightAngle(
    centerX: number,
    centerY: number,
    scale: number,
    result: ProjectionResult
  ): void {
    // Only draw if residual is significant
    const resMag = Math.sqrt(result.residual.x ** 2 + result.residual.y ** 2);
    if (resMag < 0.1) return;

    const projX = centerX + result.projection.x * scale;
    const projY = centerY + result.projection.y * scale;

    // Right angle corner at projection endpoint
    const size = 15;

    // Get perpendicular direction
    const angle = Math.atan2(this.onto.y, this.onto.x);
    const perpAngle = angle + Math.PI / 2;

    this.ctx.strokeStyle = this.config.residualColor;
    this.ctx.lineWidth = 1;

    // Draw right angle symbol
    this.ctx.beginPath();
    this.ctx.moveTo(
      projX - size * Math.cos(angle),
      projY - size * Math.sin(angle)
    );
    this.ctx.lineTo(projX, projY);
    this.ctx.lineTo(
      projX + size * Math.cos(perpAngle),
      projY + size * Math.sin(perpAngle)
    );
    this.ctx.stroke();
  }

  /**
   * Draw arrow.
   */
  private drawArrow(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    lineWidth: number,
    dashed: boolean = false
  ): void {
    const headLen = 10;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    if (dashed) {
      this.ctx.setLineDash([5, 5]);
    }
    this.ctx.stroke();
    this.ctx.setLineDash([]);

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
  private drawInfo(width: number, height: number, result: ProjectionResult): void {
    this.ctx.font = '12px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = '#333';

    const info = [
      `Scalar: ${result.scalar.toFixed(3)}`,
      `||residual||: ${Math.sqrt(result.residual.x ** 2 + result.residual.y ** 2).toFixed(3)}`,
      result.isOrthogonal ? 'Orthogonal ✓' : 'Not orthogonal',
    ];

    for (let i = 0; i < info.length; i++) {
      this.ctx.fillText(info[i], 10, height - 10 - i * 18);
    }
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<ProjectionConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<ProjectionConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create projection snapper instance.
 */
export function createProjectionSnapper(
  canvas: HTMLCanvasElement,
  config?: Partial<ProjectionConfig>
): ProjectionSnapper {
  return new ProjectionSnapper(canvas, config);
}
