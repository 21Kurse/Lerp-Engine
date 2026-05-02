/**
 * Least Squares Visualization - Linear Regression Visualizer
 *
 * Visualizes least squares linear regression:
 * - Shows data points
 * - Displays the fitted line y = mx + b
 * - Shows residual lines (vertical distance from points to line)
 * - Displays R² coefficient of determination
 * - Shows the normal equations solution
 */

import type { Vec2 } from '../../lib/math/types';
import { fitLine, LinearFitResult } from '../../lib/math/least-squares';

export interface LeastSquaresConfig {
  showPoints: boolean;
  showLine: boolean;
  showResiduals: boolean;
  showEquation: boolean;
  showR2: boolean;
  showGrid: boolean;
  pointColor: string;
  lineColor: string;
  residualColor: string;
  gridColor: string;
  opacity: number;
  pointSize: number;
}

export interface RegressionResult {
  points: Vec2[];
  fit: LinearFitResult | null;
  slope: number;
  intercept: number;
  r2: number;
  residuals: number[];
  hasFit: boolean;
}

/**
 * Least squares regression visualizer.
 */
export class LeastSquaresViz {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private points: Vec2[];
  private config: Required<LeastSquaresConfig>;
  private cachedFit: LinearFitResult | null;

  constructor(canvas: HTMLCanvasElement, config?: Partial<LeastSquaresConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.points = [];
    this.cachedFit = null;

    this.config = {
      showPoints: config?.showPoints ?? true,
      showLine: config?.showLine ?? true,
      showResiduals: config?.showResiduals ?? true,
      showEquation: config?.showEquation ?? true,
      showR2: config?.showR2 ?? true,
      showGrid: config?.showGrid ?? true,
      pointColor: config?.pointColor ?? '#e74c3c',
      lineColor: config?.lineColor ?? '#3498db',
      residualColor: config?.residualColor ?? '#2ecc71',
      gridColor: config?.gridColor ?? '#eee',
      opacity: config?.opacity ?? 0.7,
      pointSize: config?.pointSize ?? 6,
    };
  }

  /**
   * Add a data point.
   */
  addPoint(x: number, y: number): void {
    this.points.push({ x, y });
    this.cachedFit = null;
  }

  /**
   * Add multiple points.
   */
  addPoints(points: Vec2[]): void {
    this.points.push(...points);
    this.cachedFit = null;
  }

  /**
   * Clear all points.
   */
  clearPoints(): void {
    this.points = [];
    this.cachedFit = null;
  }

  /**
   * Remove point at index.
   */
  removePoint(index: number): void {
    if (index >= 0 && index < this.points.length) {
      this.points.splice(index, 1);
      this.cachedFit = null;
    }
  }

  /**
   * Get regression result.
   */
  getResult(): RegressionResult {
    let fit: LinearFitResult | null = null;
    let slope = 0;
    let intercept = 0;
    let r2 = 0;
    let residuals: number[] = [];

    if (this.points.length >= 2) {
      try {
        fit = fitLine(this.points.map((p) => [p.x, p.y] as [number, number]));
        slope = fit.slope;
        intercept = fit.intercept;
        r2 = fit.r2;
        residuals = fit.residuals;
      } catch (e) {
        // Not enough points or singular
      }
    }

    return {
      points: this.points,
      fit,
      slope,
      intercept,
      r2,
      residuals,
      hasFit: this.points.length >= 2,
    };
  }

  /**
   * Render the visualization.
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

    const result = this.getResult();

    // Draw regression line first (behind points)
    if (this.config.showLine && result.hasFit) {
      this.drawRegressionLine(centerX, centerY, scale, result);
    }

    // Draw residuals
    if (this.config.showResiduals && result.hasFit) {
      this.drawResiduals(centerX, centerY, scale, result);
    }

    // Draw points
    if (this.config.showPoints) {
      this.drawPoints(centerX, centerY, scale);
    }

    // Draw info panel
    if (this.config.showEquation || this.config.showR2) {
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
    this.ctx.moveTo(centerX - scale * 3, centerY);
    this.ctx.lineTo(centerX + scale * 3, centerY);
    this.ctx.moveTo(centerX, centerY - scale * 3);
    this.ctx.lineTo(centerX, centerY + scale * 3);
    this.ctx.stroke();
  }

  /**
   * Draw regression line.
   */
  private drawRegressionLine(
    centerX: number,
    centerY: number,
    scale: number,
    result: RegressionResult
  ): void {
    const { slope, intercept } = result;

    // Calculate line endpoints
    const xMin = -3;
    const xMax = 3;
    const yMin = slope * xMin + intercept;
    const yMax = slope * xMax + intercept;

    const x1 = centerX + xMin * scale;
    const y1 = centerY - yMin * scale;
    const x2 = centerX + xMax * scale;
    const y2 = centerY - yMax * scale;

    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.strokeStyle = this.config.lineColor;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
  }

  /**
   * Draw residual lines.
   */
  private drawResiduals(
    centerX: number,
    centerY: number,
    scale: number,
    result: RegressionResult
  ): void {
    const { slope, intercept } = result;

    this.ctx.strokeStyle = this.config.residualColor;
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([3, 3]);

    for (const point of this.points) {
      const lineY = slope * point.x + intercept;

      const x = centerX + point.x * scale;
      const yPoint = centerY - point.y * scale;
      const yLine = centerY - lineY * scale;

      this.ctx.beginPath();
      this.ctx.moveTo(x, yPoint);
      this.ctx.lineTo(x, yLine);
      this.ctx.stroke();
    }

    this.ctx.setLineDash([]);
  }

  /**
   * Draw data points.
   */
  private drawPoints(centerX: number, centerY: number, scale: number): void {
    for (const point of this.points) {
      const x = centerX + point.x * scale;
      const y = centerY - point.y * scale;

      this.ctx.beginPath();
      this.ctx.arc(x, y, this.config.pointSize, 0, Math.PI * 2);
      this.ctx.fillStyle = this.config.pointColor;
      this.ctx.fill();

      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }
  }

  /**
   * Draw info panel.
   */
  private drawInfo(width: number, height: number, result: RegressionResult): void {
    const lines: string[] = [];

    if (this.config.showEquation && result.hasFit) {
      const sign = result.intercept >= 0 ? '+' : '-';
      lines.push(
        `y = ${result.slope.toFixed(3)}x ${sign} ${Math.abs(result.intercept).toFixed(3)}`
      );
    } else if (!result.hasFit && this.points.length > 0) {
      lines.push('Need ≥2 points for fit');
    }

    if (this.config.showR2 && result.hasFit) {
      lines.push(`R² = ${result.r2.toFixed(4)}`);
    }

    if (lines.length > 0) {
      this.ctx.font = '14px sans-serif';
      this.ctx.fillStyle = '#333';
      this.ctx.textAlign = 'left';

      for (let i = 0; i < lines.length; i++) {
        this.ctx.fillText(lines[i], 10, height - 10 - i * 20);
      }
    }
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<LeastSquaresConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<LeastSquaresConfig>): void {
    this.config = { ...this.config, ...config };
    this.cachedFit = null;
  }
}

/**
 * Create least squares visualizer instance.
 */
export function createLeastSquaresViz(
  canvas: HTMLCanvasElement,
  config?: Partial<LeastSquaresConfig>
): LeastSquaresViz {
  return new LeastSquaresViz(canvas, config);
}
