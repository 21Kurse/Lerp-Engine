/**
 * Performance metadata and monitoring for 3D visualizers
 *
 * Performance Tiers:
 * - 'low': Minimal impact (< 5% frame time), safe to enable
 * - 'medium': Noticeable impact (5-15% frame time), show warning
 * - 'high': Significant impact (> 15% frame time), require confirmation
 */

export type PerformanceTier = 'low' | 'medium' | 'high';

export interface VisualizerPerformance {
  id: string;
  label: string;
  tier2D: PerformanceTier;
  tier3D: PerformanceTier;
  description: string;
  warning?: string;
}

/**
 * Performance metadata for all visualizers
 */
export const VISUALIZER_PERFORMANCE: Record<string, VisualizerPerformance> = {
  // Geometric Properties
  eigenvectors: {
    id: 'eigenvectors',
    label: 'Eigenvectors',
    tier2D: 'low',
    tier3D: 'medium',
    description: 'Displays eigenvector directions',
  },
  basisVectors: {
    id: 'basisVectors',
    label: 'Basis Vectors',
    tier2D: 'low',
    tier3D: 'low',
    description: 'Shows transformed basis vectors i, j, k',
  },
  determinant: {
    id: 'determinant',
    label: 'Determinant Area/Volume',
    tier2D: 'low',
    tier3D: 'high',
    description: 'Visualizes determinant as geometric area (2D) or volume (3D)',
    warning: '3D volume rendering uses transparency sorting and may cause lag on slower devices.',
  },
  spanShading: {
    id: 'spanShading',
    label: 'Span Shading',
    tier2D: 'low',
    tier3D: 'high',
    description: 'Shows the span region of selected vectors',
    warning:
      '3D span shading requires alpha blending and depth sorting which may reduce framerates.',
  },
  kernelImage: {
    id: 'kernelImage',
    label: 'Kernel & Image',
    tier2D: 'medium',
    tier3D: 'high',
    description: 'Displays kernel and image subspaces',
    warning: 'Multiple transparent planes may impact performance.',
  },

  // Advanced Operations
  svd: {
    id: 'svd',
    label: 'SVD Decomposition',
    tier2D: 'medium',
    tier3D: 'high',
    description: 'Singular Value Decomposition visualization',
    warning: 'Complex geometry with multiple components.',
  },
  gramSchmidt: {
    id: 'gramSchmidt',
    label: 'Gram-Schmidt',
    tier2D: 'low',
    tier3D: 'medium',
    description: 'Orthogonalization process visualization',
  },
  leastSquares: {
    id: 'leastSquares',
    label: 'Least Squares',
    tier2D: 'medium',
    tier3D: 'high',
    description: 'Least squares fit visualization',
    warning: 'Multiple data points and regression lines.',
  },
  projectionSnapper: {
    id: 'projectionSnapper',
    label: 'Projection Snapper',
    tier2D: 'low',
    tier3D: 'medium',
    description: 'Interactive projection visualization',
  },
} as const;

/**
 * Get performance info for a visualizer
 */
export function getVisualizerPerformance(
  id: string,
  is3D: boolean
): VisualizerPerformance | undefined {
  const perf = VISUALIZER_PERFORMANCE[id];
  if (!perf) return undefined;
  return { ...perf, tier2D: is3D ? perf.tier3D : perf.tier2D } as any;
}

/**
 * Check if a visualizer should show a warning
 */
export function needsPerformanceWarning(id: string, is3D: boolean): boolean {
  const perf = VISUALIZER_PERFORMANCE[id];
  if (!perf) return false;
  const tier = is3D ? perf.tier3D : perf.tier2D;
  return tier === 'high' || (tier === 'medium' && is3D);
}

/**
 * Get warning message for a visualizer
 */
export function getPerformanceWarning(id: string, is3D: boolean): string | null {
  const perf = VISUALIZER_PERFORMANCE[id];
  if (!perf || !perf.warning) return null;
  const tier = is3D ? perf.tier3D : perf.tier2D;
  if (tier === 'high' || tier === 'medium') {
    return perf.warning;
  }
  return null;
}

/**
 * FPS Monitor class for performance tracking
 */
export class FPSMonitor {
  private frames: number = 0;
  private lastTime: number = 0;
  private fps: number = 60;
  private callback?: (fps: number) => void;

  constructor(callback?: (fps: number) => void) {
    this.callback = callback;
    this.lastTime = performance.now();
  }

  tick(): void {
    this.frames++;
    const now = performance.now();
    const elapsed = now - this.lastTime;

    if (elapsed >= 1000) {
      this.fps = Math.round((this.frames * 1000) / elapsed);
      this.frames = 0;
      this.lastTime = now;
      this.callback?.(this.fps);
    }
  }

  getFPS(): number {
    return this.fps;
  }

  isLowPerformance(): boolean {
    return this.fps < 30;
  }
}
