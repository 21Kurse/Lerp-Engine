import type { Vector2D, Matrix2x2, Viewport, ComputedResult } from '../../types/index';

export interface RenderState {
  vectors: Vector2D[];
  matrices: Matrix2x2[];
  activeMatrixId: string | null;
  viewport: Viewport;
  hoveredVectorId: string | null;
  draggingVectorId: string | null;
  computedResults: ComputedResult[];
  canvasWidth: number;
  canvasHeight: number;
}

export type DrawLayer = (ctx: CanvasRenderingContext2D, state: RenderState) => void;
