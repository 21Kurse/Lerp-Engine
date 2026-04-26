/**
 * Motion Blur Layer - Vector Trail Visualization
 *
 * Creates smooth trailing effects when vectors move, simulating motion blur.
 * Uses alpha-decay canvas overlay for efficient trail rendering.
 */

export interface TrailPoint {
  x: number;
  y: number;
  age: number; // 0 to 1, where 1 is newest
  vx?: number; // Optional velocity for direction fading
  vy?: number;
}

export interface TrailOptions {
  maxLength?: number; // Maximum trail points per vector
  decayRate?: number; // Alpha decay per frame (0.01 = 1%)
  fadeOut?: boolean; // Fade out old points
  color?: string; // Trail color
  minAlpha?: number; // Minimum visible alpha
}

export interface VectorTrail {
  id: string;
  points: TrailPoint[];
  color: string;
}

/**
 * Motion blur layer for vector trail effects.
 */
export class MotionBlurLayer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private trails: Map<string, VectorTrail>;
  private options: Required<TrailOptions>;

  constructor(canvas: HTMLCanvasElement, options: TrailOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.trails = new Map();

    // Default options with sensible values
    this.options = {
      maxLength: options.maxLength ?? 20,
      decayRate: options.decayRate ?? 0.05,
      fadeOut: options.fadeOut ?? true,
      color: options.color ?? 'rgba(100, 200, 255, 0.5)',
      minAlpha: options.minAlpha ?? 0.02,
    };
  }

  /**
   * Add or update a trail for a vector.
   */
  addTrail(id: string, x: number, y: number, color?: string): void {
    let trail = this.trails.get(id);

    if (!trail) {
      trail = {
        id,
        points: [],
        color: color ?? this.options.color,
      };
      this.trails.set(id, trail);
    }

    // Add new point at vector position
    const newPoint: TrailPoint = {
      x,
      y,
      age: 1,
    };

    // Calculate velocity if we have previous point
    if (trail.points.length > 0) {
      const last = trail.points[trail.points.length - 1];
      newPoint.vx = x - last.x;
      newPoint.vy = y - last.y;
    }

    trail.points.push(newPoint);

    // Trim to max length
    if (trail.points.length > this.options.maxLength) {
      trail.points.shift();
    }
  }

  /**
   * Remove a trail by ID.
   */
  removeTrail(id: string): void {
    this.trails.delete(id);
  }

  /**
   * Clear all trails.
   */
  clear(): void {
    this.trails.clear();
  }

  /**
   * Update trail ages and remove expired trails.
   */
  update(): void {
    for (const trail of this.trails.values()) {
      // Age all points
      for (let i = trail.points.length - 1; i >= 0; i--) {
        const point = trail.points[i];
        point.age -= this.options.decayRate;

        // Remove expired points
        if (point.age <= this.options.minAlpha) {
          trail.points.splice(i, 1);
        }
      }
    }

    // Remove empty trails
    for (const [id, trail] of this.trails.entries()) {
      if (trail.points.length === 0) {
        this.trails.delete(id);
      }
    }
  }

  /**
   * Render all trails to canvas.
   */
  render(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const trail of this.trails.values()) {
      if (trail.points.length < 2) continue;

      this.ctx.beginPath();

      for (let i = 0; i < trail.points.length; i++) {
        const point = trail.points[i];
        const nextPoint = trail.points[i + 1] ?? point;

        // Calculate alpha based on age
        const alpha = this.options.fadeOut
          ? Math.max(point.age, this.options.minAlpha)
          : 1;

        // Gradient from current to next point
        const midX = (point.x + nextPoint.x) / 2;
        const midY = (point.y + nextPoint.y) / 2;

        // Parse base color and apply alpha
        const baseColor = trail.color.replace(/[\d.]+\)$/g, '');
        this.ctx.strokeStyle = baseColor.replace(')', `, ${alpha})`);
        this.ctx.lineWidth = 2 * alpha;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        this.ctx.moveTo(point.x, point.y);
        this.ctx.lineTo(midX, midY);
      }

      this.ctx.stroke();
    }
  }

  /**
   * Render trails with smooth gradient.
   */
  renderGradient(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const trail of this.trails.values()) {
      if (trail.points.length < 2) continue;

      for (let i = 0; i < trail.points.length - 1; i++) {
        const current = trail.points[i];
        const next = trail.points[i + 1];

        const alpha = this.options.fadeOut
          ? Math.max(current.age, this.options.minAlpha)
          : 1;

        // Create gradient segment
        const gradient = this.ctx.createLinearGradient(
          current.x,
          current.y,
          next.x,
          next.y
        );

        const colorStart = trail.color.replace(/[\d.]+\)$/g, '');
        const colorEnd = trail.color.replace(')', `, 0)`);

        gradient.addColorStop(0, colorStart.replace(')', `, ${alpha})`));
        gradient.addColorStop(1, colorEnd);

        this.ctx.beginPath();
        this.ctx.moveTo(current.x, current.y);
        this.ctx.lineTo(next.x, next.y);
        this.ctx.strokeStyle = gradient;
        this.ctx.lineWidth = 2 * alpha;
        this.ctx.lineCap = 'round';
        this.ctx.stroke();
      }
    }
  }

  /**
   * Get trail data for a specific vector.
   */
  getTrail(id: string): VectorTrail | undefined {
    return this.trails.get(id);
  }

  /**
   * Get all trails.
   */
  getAllTrails(): VectorTrail[] {
    return Array.from(this.trails.values());
  }

  /**
   * Set trail color for a specific vector.
   */
  setTrailColor(id: string, color: string): void {
    const trail = this.trails.get(id);
    if (trail) {
      trail.color = color;
    }
  }
}

/**
 * Create motion blur layer instance.
 */
export function createMotionBlurLayer(
  canvas: HTMLCanvasElement,
  options?: TrailOptions
): MotionBlurLayer {
  return new MotionBlurLayer(canvas, options);
}
