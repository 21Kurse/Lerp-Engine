/**
 * Performance metadata and monitoring for 3D visualizers
 *
 * Performance Tiers:
 * - 'low': Minimal impact (< 5% frame time), safe to enable
 * - 'medium': Noticeable impact (5-15% frame time), show warning
 * - 'high': Significant impact (> 15% frame time), require confirmation
 */

export type PerformanceTier = 'low' | 'medium' | 'high';

export interface PerformanceMetrics {
  tier: PerformanceTier;
  frameTimePercent: number;
  enabled: boolean;
}

export interface PerformanceStats {
  avgFrameTime: number;
  minFrameTime: number;
  maxFrameTime: number;
  sampleCount: number;
}

export function getPerformanceTierDescription(tier: PerformanceTier): string {
  switch (tier) {
    case 'low':
      return 'Minimal performance impact (< 5% frame time)';
    case 'medium':
      return 'Noticeable performance impact (5-15% frame time)';
    case 'high':
      return 'Significant performance impact (> 15% frame time)';
  }
}

export function calculatePerformanceImpact(
  featureFrameTime: number,
  totalFrameTime: number
): PerformanceTier {
  const percentage = (featureFrameTime / totalFrameTime) * 100;

  if (percentage < 5) {
    return 'low';
  } else if (percentage < 15) {
    return 'medium';
  } else {
    return 'high';
  }
}
