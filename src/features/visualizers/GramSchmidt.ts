/**
 * Gram-Schmidt Interactive Wizard
 *
 * Visualizes the Gram-Schmidt orthonormalization process step by step:
 * 1. Start with linearly independent vectors
 * 2. Project each vector onto previous orthogonal vectors
 * 3. Subtract projections to get orthogonal component
 * 4. Normalize to get unit vectors
 *
 * The result is an orthonormal basis spanning the same space.
 */

import type { Vec2 } from '../../lib/math/types';
import { orthonormalize } from '../../lib/math/gram-schmidt';

export interface GramSchmidtConfig {
  showSteps: boolean;
  showProjections: boolean;
  showOriginal: boolean;
  showOrthogonal: boolean;
  showNormalized: boolean;
  stepDuration: number;
  autoPlay: boolean;
  vectorColor: string;
  orthogonalColor: string;
  normalizedColor: string;
  projectionColor: string;
  opacity: number;
}

export type GSStep = 'input' | 'project' | 'subtract' | 'normalize' | 'complete';

export interface GramSchmidtState {
  currentStep: GSStep;
  currentVector: number; // Which vector we're processing
  totalVectors: number;
  isPlaying: boolean;
  progress: number;
}

export interface GramSchmidtResult {
  original: Vec2[];
  orthogonal: Vec2[];
  normalized: Vec2[];
  projections: Vec2[][]; // Projections at each step
  step: number;
}

/**
 * Gram-Schmidt orthonormalization visualizer.
 */
export class GramSchmidt {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: Required<GramSchmidtConfig>;
  private state: GramSchmidtState;
  private vectors: Vec2[];
  private orthogonal: Vec2[];
  private normalized: Vec2[];
  private projections: Vec2[][];
  private animationFrame: number | null = null;
  private stepStartTime: number | null = null;

  constructor(canvas: HTMLCanvasElement, config?: Partial<GramSchmidtConfig>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.vectors = [
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    this.orthogonal = [];
    this.normalized = [];
    this.projections = [];

    this.config = {
      showSteps: config?.showSteps ?? true,
      showProjections: config?.showProjections ?? true,
      showOriginal: config?.showOriginal ?? true,
      showOrthogonal: config?.showOrthogonal ?? true,
      showNormalized: config?.showNormalized ?? true,
      stepDuration: config?.stepDuration ?? 1500,
      autoPlay: config?.autoPlay ?? false,
      vectorColor: config?.vectorColor ?? '#3498db',
      orthogonalColor: config?.orthogonalColor ?? '#e74c3c',
      normalizedColor: config?.normalizedColor ?? '#2ecc71',
      projectionColor: config?.projectionColor ?? '#95a5a6',
      opacity: config?.opacity ?? 0.7,
    };

    this.state = {
      currentStep: 'input',
      currentVector: 0,
      totalVectors: this.vectors.length,
      isPlaying: false,
      progress: 0,
    };
  }

  /**
   * Set input vectors.
   */
  setVectors(vectors: Vec2[]): void {
    this.vectors = vectors;
    this.state.totalVectors = vectors.length;
    this.reset();
  }

  /**
   * Reset the process.
   */
  reset(): void {
    this.orthogonal = [];
    this.normalized = [];
    this.projections = [];
    this.state = {
      currentStep: 'input',
      currentVector: 0,
      totalVectors: this.vectors.length,
      isPlaying: false,
      progress: 0,
    };
  }

  /**
   * Get current state.
   */
  getState(): GramSchmidtState {
    return { ...this.state };
  }

  /**
   * Get current result.
   */
  getResult(): GramSchmidtResult {
    return {
      original: this.vectors,
      orthogonal: [...this.orthogonal],
      normalized: [...this.normalized],
      projections: this.projections.map((p) => [...p]),
      step: this.getCurrentStepIndex(),
    };
  }

  /**
   * Get current step index.
   */
  private getCurrentStepIndex(): number {
    const steps: GSStep[] = ['input', 'project', 'subtract', 'normalize', 'complete'];
    return steps.indexOf(this.state.currentStep);
  }

  /**
   * Start auto-play.
   */
  startAnimation(): void {
    if (this.state.isPlaying) return;
    this.state.isPlaying = true;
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
    const steps: GSStep[] = ['input', 'project', 'subtract', 'normalize', 'complete'];
    const currentIndex = steps.indexOf(this.state.currentStep);

    if (this.state.currentVector < this.vectors.length) {
      // Process next vector
      this.processVector(this.state.currentVector);
      this.state.currentVector++;
    }

    if (currentIndex < steps.length - 1) {
      this.state.currentStep = steps[currentIndex + 1];
    } else {
      this.state.currentStep = 'input';
    }

    this.state.progress = 0;
  }

  /**
   * Process a single vector through Gram-Schmidt.
   */
  private processVector(index: number): void {
    if (index >= this.vectors.length) return;

    let v = this.vectors[index];

    // Subtract projections onto previous orthogonal vectors
    for (const u of this.normalized) {
      const proj = this.project(v, u);
      v = { x: v.x - proj.x, y: v.y - proj.y };
    }

    // Normalize
    const mag = Math.sqrt(v.x * v.x + v.y * v.y);
    if (mag > 1e-10) {
      this.orthogonal.push({ x: v.x, y: v.y });
      this.normalized.push({ x: v.x / mag, y: v.y / mag });
    }
  }

  /**
   * Project vector u onto v.
   */
  private project(u: Vec2, v: Vec2): Vec2 {
    const dot = u.x * v.x + u.y * v.y;
    const magSq = v.x * v.x + v.y * v.y;
    if (magSq < 1e-10) return { x: 0, y: 0 };
    return {
      x: (dot / magSq) * v.x,
      y: (dot / magSq) * v.y,
    };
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

    if (this.state.progress >= 1) {
      this.nextStep();
      this.stepStartTime = null;
    }

    this.render();

    if (this.state.isPlaying) {
      this.animationFrame = requestAnimationFrame(() => this.animate());
    }
  }

  /**
   * Render the visualization.
   */
  render(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) / 4;

    this.ctx.clearRect(0, 0, width, height);

    // Draw grid
    this.drawGrid(centerX, centerY, scale);

    // Draw vectors based on current step
    this.drawCurrentStep(centerX, centerY, scale);

    // Draw step labels
    if (this.config.showSteps) {
      this.drawStepLabels(width, height);
    }
  }

  /**
   * Draw grid.
   */
  private drawGrid(centerX: number, centerY: number, scale: number): void {
    this.ctx.strokeStyle = '#eee';
    this.ctx.lineWidth = 1;

    // Axes
    this.ctx.beginPath();
    this.ctx.moveTo(centerX - scale * 2, centerY);
    this.ctx.lineTo(centerX + scale * 2, centerY);
    this.ctx.moveTo(centerX, centerY - scale * 2);
    this.ctx.lineTo(centerX, centerY + scale * 2);
    this.ctx.stroke();
  }

  /**
   * Draw current step visualization.
   */
  private drawCurrentStep(centerX: number, centerY: number, scale: number): void {
    const { currentStep, currentVector } = this.state;

    // Draw original vectors
    if (this.config.showOriginal) {
      for (let i = 0; i < this.vectors.length; i++) {
        const alpha = i < currentVector ? 0.3 : this.config.opacity;
        this.drawVector(
          centerX,
          centerY,
          this.vectors[i].x * scale,
          this.vectors[i].y * scale,
          this.config.vectorColor,
          alpha
        );
      }
    }

    // Draw orthogonal vectors
    if (this.config.showOrthogonal && this.orthogonal.length > 0) {
      for (let i = 0; i < this.orthogonal.length; i++) {
        this.drawVector(
          centerX,
          centerY,
          this.orthogonal[i].x * scale,
          this.orthogonal[i].y * scale,
          this.config.orthogonalColor,
          this.config.opacity
        );
      }
    }

    // Draw normalized vectors
    if (this.config.showNormalized && this.normalized.length > 0) {
      for (let i = 0; i < this.normalized.length; i++) {
        this.drawVector(
          centerX,
          centerY,
          this.normalized[i].x * scale,
          this.normalized[i].y * scale,
          this.config.normalizedColor,
          this.config.opacity
        );
      }
    }
  }

  /**
   * Draw a vector arrow.
   */
  private drawVector(
    centerX: number,
    centerY: number,
    x: number,
    y: number,
    color: string,
    alpha: number
  ): void {
    const endX = centerX + x;
    const endY = centerY + y;

    this.ctx.globalAlpha = alpha;
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 3;

    // Line
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.lineTo(endX, endY);
    this.ctx.stroke();

    // Arrowhead
    const angle = Math.atan2(y, x);
    const headLen = 10;
    this.ctx.beginPath();
    this.ctx.moveTo(endX, endY);
    this.ctx.lineTo(
      endX - headLen * Math.cos(angle - Math.PI / 6),
      endY - headLen * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.lineTo(
      endX - headLen * Math.cos(angle + Math.PI / 6),
      endY - headLen * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.closePath();
    this.ctx.fillStyle = color;
    this.ctx.fill();

    this.ctx.globalAlpha = 1;
  }

  /**
   * Draw step labels.
   */
  private drawStepLabels(width: number, height: number): void {
    const steps = ['Input', 'Project', 'Subtract', 'Normalize', 'Complete'];
    const stepWidth = width / steps.length;
    const y = height - 20;

    this.ctx.font = '12px sans-serif';

    steps.forEach((step, i) => {
      const x = i * stepWidth + stepWidth / 2;
      const isActive =
        this.state.currentStep === (step.toLowerCase() as GSStep) ||
        (step === 'Complete' && this.state.currentStep === 'complete');

      this.ctx.fillStyle = isActive ? '#333' : '#999';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(step, x, y);

      if (isActive && this.state.isPlaying) {
        this.ctx.fillStyle = '#3498db';
        this.ctx.fillRect(i * stepWidth, height - 4, stepWidth * this.state.progress, 2);
      }
    });
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<GramSchmidtConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<GramSchmidtConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create Gram-Schmidt visualizer instance.
 */
export function createGramSchmidt(
  canvas: HTMLCanvasElement,
  config?: Partial<GramSchmidtConfig>
): GramSchmidt {
  return new GramSchmidt(canvas, config);
}
