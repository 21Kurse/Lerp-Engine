/**
 * SVD Explorer - 3-Step Singular Value Decomposition Visualization
 *
 * Visualizes the Singular Value Decomposition M = U × Σ × V^T as:
 * 1. V^T: Initial rotation/reflection
 * 2. Σ: Scaling along principal axes
 * 3. U: Final rotation
 *
 * This shows how any linear transformation can be understood as
 * a sequence of simpler operations.
 */

import type { Mat2x2 } from '../../lib/math/types';
import { svd2x2, SVDResult2x2 } from '../../lib/math/svd';

export interface SVDConfig {
  showSteps: boolean;
  showOriginal: boolean;
  showReconstructed: boolean;
  stepDuration: number; // ms per step
  autoPlay: boolean;
  showVectors: boolean;
  showAxes: boolean;
  color1: string; // First basis vector color
  color2: string; // Second basis vector color
  opacity: number;
}

export type SVDStep = 'original' | 'VT' | 'Sigma' | 'U' | 'reconstructed';

export interface SVDState {
  currentStep: SVDStep;
  isPlaying: boolean;
  progress: number; // 0 to 1 through current step
}

/**
 * SVD Explorer for visualizing matrix decomposition.
 */
export class SVDExplorer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private matrix: Mat2x2;
  private svd: SVDResult2x2 | null = null;
  private config: Required<SVDConfig>;
  private state: SVDState;
  private animationFrame: number | null = null;
  private stepStartTime: number | null = null;

  constructor(canvas: HTMLCanvasElement, config?: Partial<SVDConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.matrix = { a: 1, b: 0, c: 0, d: 1 };

    this.config = {
      showSteps: config?.showSteps ?? true,
      showOriginal: config?.showOriginal ?? true,
      showReconstructed: config?.showReconstructed ?? true,
      stepDuration: config?.stepDuration ?? 2000,
      autoPlay: config?.autoPlay ?? false,
      showVectors: config?.showVectors ?? true,
      showAxes: config?.showAxes ?? true,
      color1: config?.color1 ?? '#4a90d9',
      color2: config?.color2 ?? '#d94a4a',
      opacity: config?.opacity ?? 0.7,
    };

    this.state = {
      currentStep: 'original',
      isPlaying: false,
      progress: 0,
    };
  }

  /**
   * Set the matrix to visualize.
   */
  setMatrix(matrix: Mat2x2): void {
    this.matrix = matrix;
    this.svd = svd2x2(matrix);
  }

  /**
   * Get current SVD state.
   */
  getState(): SVDState {
    return { ...this.state };
  }

  /**
   * Get SVD result.
   */
  getSVD(): SVDResult2x2 | null {
    return this.svd;
  }

  /**
   * Start auto-play animation.
   */
  startAnimation(): void {
    if (this.state.isPlaying) return;

    this.state.isPlaying = true;
    this.state.currentStep = 'original';
    this.state.progress = 0;
    this.stepStartTime = null;

    this.animate();
  }

  /**
   * Stop animation.
   */
  stopAnimation(): void {
    this.state.isPlaying = false;
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  /**
   * Go to next step.
   */
  nextStep(): void {
    const steps: SVDStep[] = ['original', 'VT', 'Sigma', 'U', 'reconstructed'];
    const currentIndex = steps.indexOf(this.state.currentStep);
    const nextIndex = (currentIndex + 1) % steps.length;
    this.goToStep(steps[nextIndex]);
  }

  /**
   * Go to previous step.
   */
  prevStep(): void {
    const steps: SVDStep[] = ['original', 'VT', 'Sigma', 'U', 'reconstructed'];
    const currentIndex = steps.indexOf(this.state.currentStep);
    const prevIndex = (currentIndex - 1 + steps.length) % steps.length;
    this.goToStep(steps[prevIndex]);
  }

  /**
   * Go to specific step.
   */
  goToStep(step: SVDStep): void {
    this.state.currentStep = step;
    this.state.progress = 0;
    this.stepStartTime = null;
  }

  /**
   * Animation loop.
   */
  private animate(): void {
    if (!this.state.isPlaying) return;

    const now = performance.now();

    if (!this.stepStartTime) {
      this.stepStartTime = now;
    }

    const elapsed = now - this.stepStartTime;
    this.state.progress = Math.min(elapsed / this.config.stepDuration, 1);

    // Move to next step when current completes
    if (this.state.progress >= 1) {
      this.nextStep();
    }

    this.render();

    if (this.state.isPlaying) {
      this.animationFrame = requestAnimationFrame(() => this.animate());
    }
  }

  /**
   * Render the SVD visualization.
   */
  render(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) / 4;

    this.ctx.clearRect(0, 0, width, height);

    // Draw axes
    if (this.config.showAxes) {
      this.drawAxes(centerX, centerY, scale);
    }

    // Draw current step
    this.drawCurrentStep(centerX, centerY, scale);

    // Draw step labels
    if (this.config.showSteps) {
      this.drawStepLabels(width, height);
    }
  }

  /**
   * Draw coordinate axes.
   */
  private drawAxes(centerX: number, centerY: number, scale: number): void {
    this.ctx.strokeStyle = '#ccc';
    this.ctx.lineWidth = 1;

    // X axis
    this.ctx.beginPath();
    this.ctx.moveTo(centerX - scale * 2, centerY);
    this.ctx.lineTo(centerX + scale * 2, centerY);
    this.ctx.stroke();

    // Y axis
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY - scale * 2);
    this.ctx.lineTo(centerX, centerY + scale * 2);
    this.ctx.stroke();
  }

  /**
   * Draw current step visualization.
   */
  private drawCurrentStep(centerX: number, centerY: number, scale: number): void {
    const { currentStep, progress } = this.state;

    // Get transformation matrices for each step
    const Vt = this.svd?.Vt || { a: 1, b: 0, c: 0, d: 1 };
    const Sigma = this.getSigmaMatrix();
    const U = this.svd?.U || { a: 1, b: 0, c: 0, d: 1 };

    let transform: Mat2x2;

    switch (currentStep) {
      case 'original':
        transform = this.matrix;
        break;
      case 'VT':
        // Interpolate from identity to V^T
        transform = this.interpolateMatrix({ a: 1, b: 0, c: 0, d: 1 }, Vt, progress);
        break;
      case 'Sigma':
        // Apply V^T fully, then interpolate scaling
        const scaled1 = this.multiplyMatrices(Sigma, Vt);
        const partialSigma = this.getPartialSigmaMatrix(progress);
        transform = this.multiplyMatrices(partialSigma, Vt);
        break;
      case 'U':
        // Apply V^T and Σ fully, interpolate U
        const fullSigmaVt = this.multiplyMatrices(Sigma, Vt);
        const partialU = this.interpolateMatrix({ a: 1, b: 0, c: 0, d: 1 }, U, progress);
        transform = this.multiplyMatrices(partialU, fullSigmaVt);
        break;
      case 'reconstructed':
        transform = this.matrix;
        break;
      default:
        transform = this.matrix;
    }

    this.drawTransformedGrid(transform, centerX, centerY, scale);
    this.drawTransformedVectors(transform, centerX, centerY, scale);
  }

  /**
   * Draw grid transformed by matrix.
   */
  private drawTransformedGrid(
    matrix: Mat2x2,
    centerX: number,
    centerY: number,
    scale: number
  ): void {
    const gridSize = 5;
    const step = scale / 2;

    this.ctx.strokeStyle = `rgba(100, 149, 237, ${this.config.opacity * 0.5})`;
    this.ctx.lineWidth = 1;

    // Draw transformed grid lines
    for (let i = -gridSize; i <= gridSize; i++) {
      // Vertical lines
      const v1 = this.transformPoint((i * step) / 2, -scale, matrix);
      const v2 = this.transformPoint((i * step) / 2, scale, matrix);
      this.ctx.beginPath();
      this.ctx.moveTo(centerX + v1.x * scale, centerY + v1.y * scale);
      this.ctx.lineTo(centerX + v2.x * scale, centerY + v2.y * scale);
      this.ctx.stroke();

      // Horizontal lines
      const h1 = this.transformPoint(-scale, (i * step) / 2, matrix);
      const h2 = this.transformPoint(scale, (i * step) / 2, matrix);
      this.ctx.beginPath();
      this.ctx.moveTo(centerX + h1.x * scale, centerY + h1.y * scale);
      this.ctx.lineTo(centerX + h2.x * scale, centerY + h2.y * scale);
      this.ctx.stroke();
    }
  }

  /**
   * Draw transformed basis vectors.
   */
  private drawTransformedVectors(
    matrix: Mat2x2,
    centerX: number,
    centerY: number,
    scale: number
  ): void {
    if (!this.config.showVectors) return;

    // Transform basis vectors
    const e1 = this.transformPoint(1, 0, matrix);
    const e2 = this.transformPoint(0, 1, matrix);

    const origin = { x: centerX, y: centerY };

    // Draw first basis vector (i-hat)
    this.drawArrow(
      origin.x,
      origin.y,
      origin.x + e1.x * scale,
      origin.y + e1.y * scale,
      this.config.color1
    );

    // Draw second basis vector (j-hat)
    this.drawArrow(
      origin.x,
      origin.y,
      origin.x + e2.x * scale,
      origin.y + e2.y * scale,
      this.config.color2
    );
  }

  /**
   * Transform a point by a 2x2 matrix.
   */
  private transformPoint(x: number, y: number, matrix: Mat2x2): { x: number; y: number } {
    return {
      x: matrix.a * x + matrix.b * y,
      y: matrix.c * x + matrix.d * y,
    };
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
   * Draw step labels.
   */
  private drawStepLabels(width: number, height: number): void {
    const steps = ['Original', 'V^T', 'Σ', 'U', 'Reconstructed'];
    const stepWidth = width / steps.length;
    const y = height - 20;

    this.ctx.font = '12px sans-serif';

    steps.forEach((step, i) => {
      const x = i * stepWidth + stepWidth / 2;
      const isActive =
        this.state.currentStep === steps[i].replace('^T', '').replace('Σ', 'Sigma').toLowerCase() ||
        (i === 0 && this.state.currentStep === 'original') ||
        (i === 4 && this.state.currentStep === 'reconstructed');

      this.ctx.fillStyle = isActive ? '#333' : '#999';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(step, x, y);

      // Progress indicator
      if (isActive && this.state.isPlaying) {
        this.ctx.fillStyle = '#4a90d9';
        this.ctx.fillRect(i * stepWidth, height - 4, stepWidth * this.state.progress, 2);
      }
    });
  }

  /**
   * Get sigma (diagonal) matrix from singular values.
   */
  private getSigmaMatrix(): Mat2x2 {
    if (!this.svd) return { a: 1, b: 0, c: 0, d: 1 };
    const [s1, s2] = this.svd.singularValues;
    return { a: s1, b: 0, c: 0, d: s2 };
  }

  /**
   * Get partial sigma matrix for interpolation.
   */
  private getPartialSigmaMatrix(t: number): Mat2x2 {
    if (!this.svd) return { a: 1, b: 0, c: 0, d: 1 };
    const [s1, s2] = this.svd.singularValues;
    return {
      a: 1 + (s1 - 1) * t,
      b: 0,
      c: 0,
      d: 1 + (s2 - 1) * t,
    };
  }

  /**
   * Interpolate between two matrices.
   */
  private interpolateMatrix(from: Mat2x2, to: Mat2x2, t: number): Mat2x2 {
    return {
      a: from.a + (to.a - from.a) * t,
      b: from.b + (to.b - from.b) * t,
      c: from.c + (to.c - from.c) * t,
      d: from.d + (to.d - from.d) * t,
    };
  }

  /**
   * Multiply two 2x2 matrices.
   */
  private multiplyMatrices(A: Mat2x2, B: Mat2x2): Mat2x2 {
    return {
      a: A.a * B.a + A.b * B.c,
      b: A.a * B.b + A.b * B.d,
      c: A.c * B.a + A.d * B.c,
      d: A.c * B.b + A.d * B.d,
    };
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<SVDConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<SVDConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create SVD Explorer instance.
 */
export function createSVDExplorer(
  canvas: HTMLCanvasElement,
  config?: Partial<SVDConfig>
): SVDExplorer {
  return new SVDExplorer(canvas, config);
}
