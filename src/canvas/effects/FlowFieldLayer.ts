/**
 * Flow Field Layer - Background Vector Field Visualization
 *
 * Renders a vector field showing the transformation w = M·v
 * for any input vector v. Uses a grid of arrows or lines to
 * visualize how the matrix transforms space.
 */

import type { Mat2x2 } from '../../lib/math/types';

export interface FlowFieldOptions {
  gridSize?: number; // Number of cells in each direction
  arrowSize?: number; // Size of arrow heads
  arrowSpacing?: number; // Spacing between arrows
  color?: string; // Base color for arrows
  opacity?: number; // Opacity level (0-1)
  showOrigin?: boolean; // Show origin point
  scale?: number; // Scale factor for arrow lengths
}

export interface VectorField {
  x: number;
  y: number;
  vx: number; // Transformed x component
  vy: number; // Transformed y component
  magnitude: number;
  angle: number;
}

/**
 * Flow field layer for visualizing matrix transformations.
 */
export class FlowFieldLayer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private matrix: Mat2x2;
  private options: Required<FlowFieldOptions>;
  private field: VectorField[][];
  private animationFrame: number | null = null;
  private isAnimating: boolean = false;

  constructor(canvas: HTMLCanvasElement, options: FlowFieldOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.matrix = { a: 1, b: 0, c: 0, d: 1 }; // Identity by default

    this.options = {
      gridSize: options.gridSize ?? 20,
      arrowSize: options.arrowSize ?? 8,
      arrowSpacing: options.arrowSpacing ?? 40,
      color: options.color ?? '#4a90d9',
      opacity: options.opacity ?? 0.6,
      showOrigin: options.showOrigin ?? true,
      scale: options.scale ?? 1,
    };

    this.field = [];
    this.computeField();
  }

  /**
   * Compute the vector field based on current matrix.
   */
  private computeField(): void {
    const { gridSize, arrowSpacing } = this.options;
    const width = this.canvas.width;
    const height = this.canvas.height;

    const cols = Math.ceil(width / arrowSpacing);
    const rows = Math.ceil(height / arrowSpacing);

    this.field = [];

    for (let i = 0; i < cols; i++) {
      this.field[i] = [];
      for (let j = 0; j < rows; j++) {
        const x = (i + 0.5) * arrowSpacing;
        const y = (j + 0.5) * arrowSpacing;

        // Vector from grid point (relative to center)
        const centerX = width / 2;
        const centerY = height / 2;
        const vx = x - centerX;
        const vy = y - centerY;

        // Apply matrix transformation: w = M·v
        const transformedX = this.matrix.a * vx + this.matrix.b * vy;
        const transformedY = this.matrix.c * vx + this.matrix.d * vy;

        // Magnitude and angle
        const magnitude = Math.sqrt(transformedX * transformedX + transformedY * transformedY);
        const angle = Math.atan2(transformedY, transformedX);

        this.field[i][j] = {
          x,
          y,
          vx: transformedX,
          vy: transformedY,
          magnitude,
          angle,
        };
      }
    }
  }

  /**
   * Update the matrix and recompute field.
   */
  setMatrix(matrix: Mat2x2): void {
    this.matrix = matrix;
    this.computeField();
  }

  /**
   * Get matrix at current state.
   */
  getMatrix(): Mat2x2 {
    return this.matrix;
  }

  /**
   * Render the flow field.
   */
  render(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw origin if enabled
    if (this.options.showOrigin) {
      this.drawOrigin();
    }

    // Draw all arrows in the field
    for (let i = 0; i < this.field.length; i++) {
      for (let j = 0; j < this.field[i].length; j++) {
        this.drawArrow(this.field[i][j]);
      }
    }
  }

  /**
   * Draw origin point.
   */
  private drawOrigin(): void {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;

    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(255, 100, 100, 0.8)';
    this.ctx.fill();
  }

  /**
   * Draw a single arrow in the vector field.
   */
  private drawArrow(field: VectorField): void {
    const { arrowSize, color, opacity, scale } = this.options;
    const { x, y, vx, vy, magnitude } = field;

    if (magnitude < 0.1) return; // Skip near-zero vectors

    // Scale the arrow length
    const scaledVx = vx * scale;
    const scaledVy = vy * scale;

    // End point of arrow
    const endX = x + scaledVx * 0.3; // Scale down for visibility
    const endY = y + scaledVy * 0.3;

    // Angle of the arrow
    const angle = Math.atan2(scaledVy, scaledVx);

    // Draw arrow line
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(endX, endY);
    this.ctx.strokeStyle = this.hexToRgba(color, opacity);
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();

    // Draw arrowhead
    this.ctx.beginPath();
    this.ctx.moveTo(endX, endY);
    this.ctx.lineTo(
      endX - arrowSize * Math.cos(angle - Math.PI / 6),
      endY - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.lineTo(
      endX - arrowSize * Math.cos(angle + Math.PI / 6),
      endY - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.closePath();
    this.ctx.fillStyle = this.hexToRgba(color, opacity);
    this.ctx.fill();
  }

  /**
   * Helper to convert hex to rgba.
   */
  private hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Render with magnitude-based coloring.
   */
  renderColorByMagnitude(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.options.showOrigin) {
      this.drawOrigin();
    }

    // Find max magnitude for normalization
    let maxMag = 0;
    for (let i = 0; i < this.field.length; i++) {
      for (let j = 0; j < this.field[i].length; j++) {
        maxMag = Math.max(maxMag, this.field[i][j].magnitude);
      }
    }

    // Draw arrows colored by magnitude
    for (let i = 0; i < this.field.length; i++) {
      for (let j = 0; j < this.field[i].length; j++) {
        const field = this.field[i][j];
        const normalizedMag = maxMag > 0 ? field.magnitude / maxMag : 0;

        // Color from blue (low) to red (high)
        const r = Math.floor(255 * normalizedMag);
        const b = Math.floor(255 * (1 - normalizedMag));
        const color = `rgba(${r}, 100, ${b}, ${this.options.opacity})`;

        this.drawColoredArrow(field, color);
      }
    }
  }

  /**
   * Draw arrow with custom color.
   */
  private drawColoredArrow(field: VectorField, color: string): void {
    const { arrowSize, scale } = this.options;
    const { x, y, vx, vy } = field;

    if (field.magnitude < 0.1) return;

    const scaledVx = vx * scale;
    const scaledVy = vy * scale;
    const endX = x + scaledVx * 0.3;
    const endY = y + scaledVy * 0.3;
    const angle = Math.atan2(scaledVy, scaledVx);

    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(endX, endY);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(endX, endY);
    this.ctx.lineTo(
      endX - arrowSize * Math.cos(angle - Math.PI / 6),
      endY - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    this.ctx.lineTo(
      endX - arrowSize * Math.cos(angle + Math.PI / 6),
      endY - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    this.ctx.closePath();
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  /**
   * Get field value at specific position.
   */
  getFieldAt(x: number, y: number): VectorField | undefined {
    const { arrowSpacing } = this.options;
    const i = Math.floor(x / arrowSpacing);
    const j = Math.floor(y / arrowSpacing);

    if (i >= 0 && i < this.field.length && j >= 0 && j < this.field[0]?.length) {
      return this.field[i][j];
    }

    return undefined;
  }

  /**
   * Get the entire field data.
   */
  getField(): VectorField[][] {
    return this.field;
  }

  /**
   * Resize canvas and recompute field.
   */
  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.computeField();
  }

  /**
   * Set animation options.
   */
  setOptions(options: Partial<FlowFieldOptions>): void {
    this.options = { ...this.options, ...options };
    this.computeField();
  }
}

/**
 * Create flow field layer instance.
 */
export function createFlowFieldLayer(
  canvas: HTMLCanvasElement,
  options?: FlowFieldOptions
): FlowFieldLayer {
  return new FlowFieldLayer(canvas, options);
}
