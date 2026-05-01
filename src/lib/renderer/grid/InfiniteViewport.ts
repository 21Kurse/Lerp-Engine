/**
 * Cell size for the infinite grid system.
 * All world coordinates are divided into cells of this size.
 */
export const CELL_SIZE = 1000;

/**
 * Represents a point in 2D space
 */
export interface Point2D {
  x: number;
  y: number;
}

/**
 * Legacy viewport format for backward compatibility
 */
export interface LegacyViewport {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

/**
 * InfiniteViewport represents a cell-based viewport with precision guarantees.
 * - cellX, cellY: The current cell coordinates (integer)
 * - fractX, fractY: The fractional offset within the cell (0 to 1)
 * - scale: The current zoom scale
 * - canvasWidth, canvasHeight: The canvas dimensions
 */
export interface InfiniteViewport {
  cellX: number;
  cellY: number;
  fractX: number;
  fractY: number;
  scale: number;
  canvasWidth: number;
  canvasHeight: number;
}

/**
 * Creates a new InfiniteViewport instance
 * @param width - Canvas width
 * @param height - Canvas height
 * @param initialScale - Initial zoom scale (default: 1)
 * @returns A new InfiniteViewport centered at origin
 */
export function createInfiniteViewport(
  width: number,
  height: number,
  initialScale: number = 1
): InfiniteViewport {
  return {
    cellX: 0,
    cellY: 0,
    fractX: 0.5,
    fractY: 0.5,
    scale: initialScale,
    canvasWidth: width,
    canvasHeight: height,
  };
}

/**
 * Converts InfiniteViewport to legacy viewport format for backward compatibility
 */
export function toLegacyViewport(vp: InfiniteViewport): LegacyViewport {
  // World origin at the center of the viewport
  const worldOriginX = (vp.cellX + vp.fractX - 0.5) * CELL_SIZE;
  const worldOriginY = (vp.cellY + vp.fractY - 0.5) * CELL_SIZE;

  // Legacy viewport: top-left corner in world space
  return {
    x: worldOriginX - vp.canvasWidth / 2 / vp.scale,
    y: worldOriginY - vp.canvasHeight / 2 / vp.scale,
    width: vp.canvasWidth,
    height: vp.canvasHeight,
    scale: vp.scale,
  };
}

/**
 * Transforms a world coordinate point to canvas (screen) coordinates
 * @param point - World coordinate point
 * @param vp - The current viewport
 * @returns Canvas coordinate point
 */
export function worldToCanvas(point: Point2D, vp: InfiniteViewport): Point2D {
  // World origin at the center of the viewport
  const worldOriginX = (vp.cellX + vp.fractX - 0.5) * CELL_SIZE;
  const worldOriginY = (vp.cellY + vp.fractY - 0.5) * CELL_SIZE;

  // Convert to canvas: scale and offset to center
  const canvasX = (point.x - worldOriginX) * vp.scale + vp.canvasWidth / 2;
  const canvasY = (point.y - worldOriginY) * vp.scale + vp.canvasHeight / 2;

  return { x: canvasX, y: canvasY };
}

/**
 * Transforms a canvas (screen) coordinate point to world coordinates
 * @param point - Canvas coordinate point
 * @param vp - The current viewport
 * @returns World coordinate point
 */
export function canvasToWorld(point: Point2D, vp: InfiniteViewport): Point2D {
  // World origin at the center of the viewport
  const worldOriginX = (vp.cellX + vp.fractX - 0.5) * CELL_SIZE;
  const worldOriginY = (vp.cellY + vp.fractY - 0.5) * CELL_SIZE;

  // Convert from canvas to world: undo scale and offset
  const worldX = (point.x - vp.canvasWidth / 2) / vp.scale + worldOriginX;
  const worldY = (point.y - vp.canvasHeight / 2) / vp.scale + worldOriginY;

  return { x: worldX, y: worldY };
}
