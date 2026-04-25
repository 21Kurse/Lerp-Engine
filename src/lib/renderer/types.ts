import type { Vector2D, Matrix2x2, Viewport, ComputedResult, Vector3D, Matrix3x3, ComputedResult3D } from '../../types/index';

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

// ── 3D render state (no viewport — camera handles projection) ──

export interface RenderState3D {
  vectors: Vector3D[];
  matrices: Matrix3x3[];
  activeMatrixId: string | null;
  hoveredVectorId: string | null;
  draggingVectorId: string | null;
  computedResults: ComputedResult3D[];
}
