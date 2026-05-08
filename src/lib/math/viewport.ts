import type { Viewport } from '../../types/index';

export const MIN_SCALE = 1;
export const MAX_SCALE = 5000;
const DEFAULT_SCALE = 60; // pixels per world unit

export function createViewport(w: number, h: number): Viewport {
  // Center the origin in the canvas
  return { originX: w / 2, originY: h / 2, scale: DEFAULT_SCALE };
}

export function worldToCanvas(
  point: { x: number; y: number },
  vp: Viewport
): { x: number; y: number } {
  // Y is flipped because canvas Y goes down but world Y goes up
  return {
    x: vp.originX + point.x * vp.scale,
    y: vp.originY - point.y * vp.scale,
  };
}

export function canvasToWorld(
  point: { x: number; y: number },
  vp: Viewport
): { x: number; y: number } {
  return {
    x: (point.x - vp.originX) / vp.scale,
    y: -(point.y - vp.originY) / vp.scale,
  };
}

export function zoomToward(vp: Viewport, factor: number, cx: number, cy: number): Viewport {
  // Zoom toward point (cx, cy) in canvas coordinates
  // Keep the world point under the cursor fixed during zoom
  const world = canvasToWorld({ x: cx, y: cy }, vp);
  let newScale = vp.scale * factor;
  newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));
  // Adjust origin so the world point stays under the cursor
  return {
    originX: cx - world.x * newScale,
    originY: cy + world.y * newScale,
    scale: newScale,
  };
}

export function resetViewport(w: number, h: number): Viewport {
  return createViewport(w, h);
}
