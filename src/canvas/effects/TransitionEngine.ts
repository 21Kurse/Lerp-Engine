/**
 * Transition Engine for matrix transformation morphing.
 *
 * Provides smooth 600ms animations when transitioning between
 * matrix transformations, using easing functions for natural motion.
 */

import { lerpMatrix, easeInOutCubic } from '../../lib/math/interpolation';

type Mat2x2 = { a: number; b: number; c: number; d: number };

export interface TransitionOptions {
  duration?: number; // milliseconds, default 600
  easing?: (t: number) => number; // default easeInOutCubic
  onComplete?: () => void;
}

export interface TransitionState {
  isAnimating: boolean;
  progress: number; // 0 to 1
  fromMatrix: Mat2x2 | null;
  toMatrix: Mat2x2 | null;
}

/**
 * Transition engine for smooth matrix morphing.
 */
export class TransitionEngine {
  private animationFrame: number | null = null;
  private startTime: number | null = null;
  private currentMatrix: Mat2x2;
  private fromMatrix: Mat2x2;
  private toMatrix: Mat2x2;
  private duration: number;
  private easing: (t: number) => number;
  private onFrame: (matrix: Mat2x2, progress: number) => void;
  private onComplete: () => void;

  constructor(
    initialMatrix: Mat2x2,
    targetMatrix: Mat2x2,
    onFrame: (matrix: Mat2x2, progress: number) => void,
    options: TransitionOptions = {}
  ) {
    this.currentMatrix = initialMatrix;
    this.fromMatrix = initialMatrix;
    this.toMatrix = targetMatrix;
    this.duration = options.duration ?? 600;
    this.easing = options.easing ?? easeInOutCubic;
    this.onFrame = onFrame;
    this.onComplete = options.onComplete ?? (() => {});
  }

  /**
   * Start the transition animation.
   */
  start(): void {
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
    }

    this.startTime = null;
    this.animationFrame = requestAnimationFrame(this.animate.bind(this));
  }

  /**
   * Cancel the ongoing transition.
   */
  cancel(): void {
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  /**
   * Update the target matrix during animation.
   */
  setTarget(target: Mat2x2): void {
    // If we're already animating, use current as from
    this.fromMatrix = this.currentMatrix;
    this.toMatrix = target;
    this.startTime = null; // Reset timing
  }

  private animate(timestamp: number): void {
    if (!this.startTime) {
      this.startTime = timestamp;
    }

    const elapsed = timestamp - this.startTime;
    const rawProgress = Math.min(elapsed / this.duration, 1);
    const easedProgress = this.easing(rawProgress);

    // Interpolate matrix
    this.currentMatrix = lerpMatrix(this.fromMatrix, this.toMatrix, easedProgress);

    // Call callback
    this.onFrame(this.currentMatrix, rawProgress);

    // Continue or complete
    if (rawProgress < 1) {
      this.animationFrame = requestAnimationFrame(this.animate.bind(this));
    } else {
      this.animationFrame = null;
      this.onComplete();
    }
  }
}

/**
 * Animate matrix transition with callback.
 * @param from - Starting matrix
 * @param to - Target matrix
 * @param duration - Animation duration in ms
 * @param onFrame - Callback for each frame
 * @param onComplete - Callback when complete
 */
export function animateMatrixTransition(
  from: Mat2x2,
  to: Mat2x2,
  onFrame: (matrix: Mat2x2, progress: number) => void,
  duration: number = 600,
  onComplete?: () => void
): () => void {
  const engine = new TransitionEngine(from, to, onFrame, { duration, onComplete });
  engine.start();

  // Return cancel function
  return () => engine.cancel();
}
