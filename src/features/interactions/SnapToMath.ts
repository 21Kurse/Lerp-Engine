/**
 * SnapToMath - Magnetic Snapping for Linear Algebra Visualization
 *
 * Provides magnetic snapping functionality for vectors and matrices:
 * - Snap to axes (x, y, origin)
 * - Snap to grid lines
 * - Snap to other vectors/matrices
 * - Visual feedback for snap targets
 */

import type { Vec2, Vec3 } from '../../lib/math/types';

export interface SnapTarget {
  type: 'axis-x' | 'axis-y' | 'origin' | 'grid' | 'vector' | 'matrix';
  x: number;
  y: number;
  label?: string;
  distance: number;
}

export interface SnapResult {
  originalX: number;
  originalY: number;
  snappedX: number;
  snappedY: number;
  target: SnapTarget | null;
  snapped: boolean;
}

export interface SnapToMathConfig {
  enabled: boolean;
  snapToAxes: boolean;
  snapToOrigin: boolean;
  snapToGrid: boolean;
  snapToVectors: boolean;
  snapThreshold: number; // pixels
  gridSnapInterval: number; // grid units
  showVisualFeedback: boolean;
  visualFeedbackColor: string;
  visualFeedbackSize: number;
}

export type SnapCallback = (result: SnapResult) => void;

/**
 * SnapToMath class for magnetic snapping functionality.
 */
export class SnapToMath {
  private config: Required<SnapToMathConfig>;
  private container: HTMLElement | null;
  private feedbackElement: HTMLElement | null;
  private onSnap: SnapCallback | null;
  private gridOriginX: number;
  private gridOriginY: number;
  private gridScale: number;

  constructor(
    container: HTMLElement | null,
    config?: Partial<SnapToMathConfig>,
    onSnap?: SnapCallback
  ) {
    this.container = container;
    this.feedbackElement = null;
    this.onSnap = onSnap ?? null;
    this.gridOriginX = 0;
    this.gridOriginY = 0;
    this.gridScale = 1;

    this.config = {
      enabled: config?.enabled ?? true,
      snapToAxes: config?.snapToAxes ?? true,
      snapToOrigin: config?.snapToOrigin ?? true,
      snapToGrid: config?.snapToGrid ?? true,
      snapToVectors: config?.snapToVectors ?? true,
      snapThreshold: config?.snapThreshold ?? 15,
      gridSnapInterval: config?.gridSnapInterval ?? 1,
      showVisualFeedback: config?.showVisualFeedback ?? true,
      visualFeedbackColor: config?.visualFeedbackColor ?? '#3b82f6',
      visualFeedbackSize: config?.visualFeedbackSize ?? 8,
    };

    this.initVisualFeedback();
  }

  /**
   * Initialize visual feedback element.
   */
  private initVisualFeedback(): void {
    if (!this.container || !this.config.showVisualFeedback) return;

    this.feedbackElement = document.createElement('div');
    this.feedbackElement.style.position = 'absolute';
    this.feedbackElement.style.pointerEvents = 'none';
    this.feedbackElement.style.zIndex = '1000';
    this.feedbackElement.style.display = 'none';
    this.feedbackElement.style.borderRadius = '50%';
    this.feedbackElement.style.backgroundColor = this.config.visualFeedbackColor;
    this.feedbackElement.style.width = `${this.config.visualFeedbackSize}px`;
    this.feedbackElement.style.height = `${this.config.visualFeedbackSize}px`;
    this.feedbackElement.style.transform = 'translate(-50%, -50%)';

    this.container?.appendChild(this.feedbackElement);
  }

  /**
   * Show visual feedback at position.
   */
  private showFeedback(x: number, y: number): void {
    if (!this.feedbackElement || !this.config.showVisualFeedback) return;

    this.feedbackElement.style.display = 'block';
    this.feedbackElement.style.left = `${x}px`;
    this.feedbackElement.style.top = `${y}px`;
  }

  /**
   * Hide visual feedback.
   */
  private hideFeedback(): void {
    if (!this.feedbackElement) return;
    this.feedbackElement.style.display = 'none';
  }

  /**
   * Set grid parameters for coordinate conversion.
   */
  setGridParams(originX: number, originY: number, scale: number): void {
    this.gridOriginX = originX;
    this.gridOriginY = originY;
    this.gridScale = scale;
  }

  /**
   * Calculate distance from point to line segment.
   */
  private distanceToLine(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): number {
    const A = px - x1;
    const B = py - y1;
    const C = x2 - x1;
    const D = y2 - y1;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;

    if (lenSq !== 0) {
      param = dot / lenSq;
    }

    let xx, yy;

    if (param < 0) {
      xx = x1;
      yy = y1;
    } else if (param > 1) {
      xx = x2;
      yy = y2;
    } else {
      xx = x1 + param * C;
      yy = y1 + param * D;
    }

    const dx = px - xx;
    const dy = py - yy;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Find snap targets for a given position.
   */
  findSnapTargets(
    x: number,
    y: number,
    vectors?: Array<{ id: string; x: number; y: number }>,
    matrices?: Array<{ id: string; x: number; y: number }>
  ): SnapTarget[] {
    const targets: SnapTarget[] = [];
    const threshold = this.config.snapThreshold;

    // Snap to origin
    if (this.config.snapToOrigin) {
      const distToOrigin = Math.sqrt(x * x + y * y);
      if (distToOrigin < threshold) {
        targets.push({
          type: 'origin',
          x: 0,
          y: 0,
          label: 'Origin',
          distance: distToOrigin,
        });
      }
    }

    // Snap to axes
    if (this.config.snapToAxes) {
      // X-axis (y = 0)
      if (Math.abs(y) < threshold) {
        targets.push({
          type: 'axis-x',
          x: x,
          y: 0,
          label: 'X-axis',
          distance: Math.abs(y),
        });
      }

      // Y-axis (x = 0)
      if (Math.abs(x) < threshold) {
        targets.push({
          type: 'axis-y',
          x: 0,
          y: y,
          label: 'Y-axis',
          distance: Math.abs(x),
        });
      }
    }

    // Snap to grid lines (only if enabled)
    if (this.config.snapToGrid) {
      const interval = this.config.gridSnapInterval;
      const snapX = Math.round(x / interval) * interval;
      const snapY = Math.round(y / interval) * interval;

      // Only add grid snap if close to a different grid line
      if (Math.abs(x - snapX) < threshold && Math.abs(x - snapX) > 0.001) {
        targets.push({
          type: 'grid',
          x: snapX,
          y: y,
          label: `Grid X=${snapX}`,
          distance: Math.abs(x - snapX),
        });
      }

      if (Math.abs(y - snapY) < threshold && Math.abs(y - snapY) > 0.001) {
        targets.push({
          type: 'grid',
          x: x,
          y: snapY,
          label: `Grid Y=${snapY}`,
          distance: Math.abs(y - snapY),
        });
      }
    }

    // Snap to vectors
    if (this.config.snapToVectors && vectors) {
      vectors.forEach((v) => {
        const dx = x - v.x;
        const dy = y - v.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < threshold) {
          targets.push({
            type: 'vector',
            x: v.x,
            y: v.y,
            label: `Vector ${v.id}`,
            distance: dist,
          });
        }
      });
    }

    // Snap to matrices
    if (this.config.snapToVectors && matrices) {
      matrices.forEach((m) => {
        const dx = x - m.x;
        const dy = y - m.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < threshold) {
          targets.push({
            type: 'matrix',
            x: m.x,
            y: m.y,
            label: `Matrix ${m.id}`,
            distance: dist,
          });
        }
      });
    }

    // Sort by distance (closest first)
    return targets.sort((a, b) => a.distance - b.distance);
  }

  /**
   * Snap a position to the nearest snap target.
   */
  snap(
    x: number,
    y: number,
    vectors?: Array<{ id: string; x: number; y: number }>,
    matrices?: Array<{ id: string; x: number; y: number }>
  ): SnapResult {
    if (!this.config.enabled) {
      return {
        originalX: x,
        originalY: y,
        snappedX: x,
        snappedY: y,
        target: null,
        snapped: false,
      };
    }

    const targets = this.findSnapTargets(x, y, vectors, matrices);

    if (targets.length > 0) {
      const closest = targets[0];
      const result: SnapResult = {
        originalX: x,
        originalY: y,
        snappedX: closest.x,
        snappedY: closest.y,
        target: closest,
        snapped: true,
      };

      // Show visual feedback
      if (this.config.showVisualFeedback) {
        this.showFeedback(closest.x, closest.y);
      }

      // Trigger callback
      if (this.onSnap) {
        this.onSnap(result);
      }

      return result;
    }

    // No snap target found
    this.hideFeedback();

    const result: SnapResult = {
      originalX: x,
      originalY: y,
      snappedX: x,
      snappedY: y,
      target: null,
      snapped: false,
    };

    if (this.onSnap) {
      this.onSnap(result);
    }

    return result;
  }

  /**
   * Snap to grid only (ignore other targets).
   */
  snapToGrid(x: number, y: number): SnapResult {
    const interval = this.config.gridSnapInterval;
    const snapX = Math.round(x / interval) * interval;
    const snapY = Math.round(y / interval) * interval;

    const result: SnapResult = {
      originalX: x,
      originalY: y,
      snappedX: snapX,
      snappedY: snapY,
      target: {
        type: 'grid',
        x: snapX,
        y: snapY,
        label: `Grid (${snapX}, ${snapY})`,
        distance: Math.abs(x - snapX) + Math.abs(y - snapY),
      },
      snapped: true,
    };

    if (this.onSnap) {
      this.onSnap(result);
    }

    return result;
  }

  /**
   * Snap to origin.
   */
  snapToOrigin(x: number, y: number): SnapResult {
    const result: SnapResult = {
      originalX: x,
      originalY: y,
      snappedX: 0,
      snappedY: 0,
      target: {
        type: 'origin',
        x: 0,
        y: 0,
        label: 'Origin',
        distance: Math.sqrt(x * x + y * y),
      },
      snapped: true,
    };

    if (this.onSnap) {
      this.onSnap(result);
    }

    return result;
  }

  /**
   * Check if snapping is enabled.
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Enable or disable snapping.
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    if (!enabled) {
      this.hideFeedback();
    }
  }

  /**
   * Toggle snapping on/off.
   */
  toggleEnabled(): boolean {
    this.config.enabled = !this.config.enabled;
    return this.config.enabled;
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<SnapToMathConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<SnapToMathConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set snap callback.
   */
  setOnSnap(callback: SnapCallback | null): void {
    this.onSnap = callback;
  }

  /**
   * Destroy visual feedback.
   */
  destroy(): void {
    this.hideFeedback();
    if (this.feedbackElement && this.container) {
      this.container.removeChild(this.feedbackElement);
    }
    this.feedbackElement = null;
    this.container = null;
    this.onSnap = null;
  }
}

/**
 * Create SnapToMath instance.
 */
export function createSnapToMath(
  container: HTMLElement | null,
  config?: Partial<SnapToMathConfig>,
  onSnap?: SnapCallback
): SnapToMath {
  return new SnapToMath(container, config, onSnap);
}
