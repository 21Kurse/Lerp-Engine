/**
 * Performance metadata and monitoring for 3D visualizers
 *
 * Performance Tiers:
 * - 'low': Minimal impact (< 5% frame time), safe to enable
 * - 'medium': Noticeable impact (5-15% frame time), show warning
 * - 'high': Significant impact (> 15% frame time), require confirmation
 */

export type PerformanceTier = 'low