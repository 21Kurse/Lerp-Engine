import type {
  Vector2D,
  Matrix2x2,
  Viewport,
  ComputedResult,
  Vector3D,
  Matrix3x3,
  ComputedResult3D,
  EigenPair,
  ComplexEigenPair,
} from '../../types/index';
import type { SVDResult2x2 } from '../math/svd';
import type { ExtraDrawable2D } from '../engine/LerpEngine';

/** Canvas-relevant theme colors passed into the render loop. */
export interface CanvasTheme {
  canvasBg: string;
  gridMinor: string;
  gridMajor: string;
  axisColor: string;
  tickLabelColor: string;
  tooltipBg: string;
  tooltipText: string;
}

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
  /** Theme colors for canvas rendering */
  canvasTheme?: CanvasTheme;
  /** Active visualizer toggles */
  visualizerStates?: Record<string, boolean>;
  /** Selected vector IDs for specific visualizers */
  visualizerArgs?: Record<string, string[]>;
  /** Active conformal mapping type */
  complexMapping?: 'none' | 'square' | 'exp' | 'invert';
  /** Pre-computed eigen-decomposition result */
  eigenResult?: { real: EigenPair[]; complex: ComplexEigenPair[] } | null;
  /** Pre-computed Gram-Schmidt orthonormal basis */
  gramSchmidtBasis?: Array<{ x: number; y: number }>;
  /** Pre-computed SVD result */
  svdResult?: SVDResult2x2 | null;
  /** Transient visual elements from the animation engine (e.g. sliding vector in tip-to-tail) */
  extraDrawables?: ExtraDrawable2D[];
  /** Interpolated matrix for matrix_transform animation (identity→target at current t). */
  interpolatedMatrix?: Matrix2x2 | null;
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
  canvasTheme?: CanvasTheme;
  visualizerStates?: Record<string, boolean>;
  visualizerArgs?: Record<string, string[]>;
}
