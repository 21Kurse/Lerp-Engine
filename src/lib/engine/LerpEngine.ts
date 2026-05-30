/**
 * LerpEngine — deterministic, state-driven animation engine.
 *
 * Manages source/target snapshots as Float64Array buffers and computes
 * interpolated output in-place each frame. The `t` parameter drives
 * interpolation: t=0 → source state, t=1 → target state.
 *
 * Animation types:
 * - origin_to_result: Simple lerp from (0,0) → result position.
 * - tip_to_tail: Two-phase animation — Vector B slides to A's tip,
 *   then the resultant grows from origin.
 * - matrix_transform: Interpolates basis vectors and grid from identity
 *   to target matrix.
 *
 * Design:
 * - Buffers are allocated once and mutated in-place (zero GC in hot path).
 * - `t` is stored internally; external code reads it via getT().
 * - Animation uses requestAnimationFrame timing via tick().
 * - Scrubbing always works: compute2D(t) is valid for any t regardless of mode.
 */

import type {
  Vector2D,
  Vector3D,
  Matrix2x2,
  Matrix3x3,
  ComputedResult,
  ComputedResult3D,
  AnimationType,
} from '../../types/index';
import { lerpVec2, lerpVec3, lerpMat2, lerpMat3 } from '../math/lerp';

// ── Types ─────────────────────────────────────────────────────

export type LerpMode = 'idle' | 'animating' | 'animating_slide' | 'manual';

export interface LerpSnapshot2D {
  /** Packed vector coords: [x0,y0, x1,y1, ...] stride 2 */
  vectors: Float64Array;
  /** Packed matrix entries: [a0,b0,c0,d0, ...] stride 4 */
  matrices: Float64Array;
  /** Packed computed result coords: [x0,y0, ...] stride 2 */
  computedResults: Float64Array;
  /** Number of vectors (length = vectors.length / 2) */
  vectorCount: number;
  /** Number of matrices (length = matrices.length / 4) */
  matrixCount: number;
  /** Number of computed results (length = computedResults.length / 2) */
  resultCount: number;
}

export interface LerpSnapshot3D {
  vectors: Float64Array; // stride 3
  matrices: Float64Array; // stride 9
  computedResults: Float64Array; // stride 3
  vectorCount: number;
  matrixCount: number;
  resultCount: number;
}

/** Transient visual element exposed by the engine for the renderer. */
export interface ExtraDrawable2D {
  tail: { x: number; y: number };
  head: { x: number; y: number };
  color: string;
  label: string;
  dashed?: boolean;
  opacity?: number; // 0..1, for fade-out transitions
}

// ── Helpers ───────────────────────────────────────────────────

function packVec2(vectors: Vector2D[]): Float64Array {
  const buf = new Float64Array(vectors.length * 2);
  for (let i = 0; i < vectors.length; i++) {
    buf[i * 2] = vectors[i].x;
    buf[i * 2 + 1] = vectors[i].y;
  }
  return buf;
}

function packVec3(vectors: Vector3D[]): Float64Array {
  const buf = new Float64Array(vectors.length * 3);
  for (let i = 0; i < vectors.length; i++) {
    buf[i * 3] = vectors[i].x;
    buf[i * 3 + 1] = vectors[i].y;
    buf[i * 3 + 2] = vectors[i].z;
  }
  return buf;
}

function packMat2(matrices: Matrix2x2[]): Float64Array {
  const buf = new Float64Array(matrices.length * 4);
  for (let i = 0; i < matrices.length; i++) {
    const m = matrices[i];
    buf[i * 4] = m.a;
    buf[i * 4 + 1] = m.b;
    buf[i * 4 + 2] = m.c;
    buf[i * 4 + 3] = m.d;
  }
  return buf;
}

function packMat3(matrices: Matrix3x3[]): Float64Array {
  const buf = new Float64Array(matrices.length * 9);
  for (let i = 0; i < matrices.length; i++) {
    const m = matrices[i];
    const o = i * 9;
    buf[o] = m.m00;
    buf[o + 1] = m.m01;
    buf[o + 2] = m.m02;
    buf[o + 3] = m.m10;
    buf[o + 4] = m.m11;
    buf[o + 5] = m.m12;
    buf[o + 6] = m.m20;
    buf[o + 7] = m.m21;
    buf[o + 8] = m.m22;
  }
  return buf;
}

function packResults2D(results: ComputedResult[]): Float64Array {
  const buf = new Float64Array(results.length * 2);
  for (let i = 0; i < results.length; i++) {
    buf[i * 2] = results[i].vector.x;
    buf[i * 2 + 1] = results[i].vector.y;
  }
  return buf;
}

function packResults3D(results: ComputedResult3D[]): Float64Array {
  const buf = new Float64Array(results.length * 3);
  for (let i = 0; i < results.length; i++) {
    buf[i * 3] = results[i].vector.x;
    buf[i * 3 + 1] = results[i].vector.y;
    buf[i * 3 + 2] = results[i].vector.z;
  }
  return buf;
}

/** Ensure `buf` has at least `len` elements, reallocating if needed. */
function ensureSize(buf: Float64Array, len: number): Float64Array {
  if (buf.length >= len) return buf;
  return new Float64Array(len);
}

// ── Engine ────────────────────────────────────────────────────

export class LerpEngine {
  // 2D snapshots
  private _src2D: LerpSnapshot2D = this._empty2D();
  private _tgt2D: LerpSnapshot2D = this._empty2D();
  private _out2D: LerpSnapshot2D = this._empty2D();

  // 3D snapshots
  private _src3D: LerpSnapshot3D = this._empty3D();
  private _tgt3D: LerpSnapshot3D = this._empty3D();
  private _out3D: LerpSnapshot3D = this._empty3D();

  // Interpolation state
  private _t: number = 1;
  private _mode: LerpMode = 'idle';
  private _duration: number = 1000; // ms for 0→1 animation
  private _animStartTime: number = 0;
  private _animFromT: number = 0;
  private _animToT: number = 1;

  // Whether we're in 3D mode
  private _is3D: boolean = false;

  /** Optional callback fired when the engine's T is updated manually via scrub. */
  public onScrub?: () => void;

  /** Cached result metadata (id, label, color, operationType) so the render loop
   *  can reconstruct lerpResults without waiting for React state sync. */
  private _resultMeta2D: { id: string; label: string; color: string; operationType?: string }[] =
    [];
  private _resultMeta3D: { id: string; label: string; color: string; operationType?: string }[] =
    [];

  /** Store result metadata for the 3D render loop to read during animation. */
  setResultMeta3D(
    results: { id: string; label: string; color: string; operationType?: string }[]
  ): void {
    this._resultMeta3D = results;
  }
  getResultMeta3D(): { id: string; label: string; color: string; operationType?: string }[] {
    return this._resultMeta3D;
  }

  /** Store result metadata for the 2D render loop. */
  setResultMeta2D(
    results: { id: string; label: string; color: string; operationType?: string }[]
  ): void {
    this._resultMeta2D = results;
  }
  getResultMeta2D(): { id: string; label: string; color: string; operationType?: string }[] {
    return this._resultMeta2D;
  }

  // ── Animation type & tip-to-tail state ──────────────────────

  private _animationType: AnimationType = 'origin_to_result';

  /** Independent timing parameter for the tip-to-tail slide phase [0..1]. */
  private _slideProgress: number = 0;
  private _slideStartTime: number = 0;

  /** Operand vectors for tip-to-tail animation. */
  private _tttA: { x: number; y: number } | null = null;
  private _tttB: { x: number; y: number } | null = null;
  private _tttBColor: string = '#4ECDC4';
  private _tttBLabel: string = '';

  /** Fade-out opacity for the sliding vector after animation completes [0..1].
   *  1 = fully visible, 0 = fully faded. Drives the exit state machine. */
  private _tttFade: number = 1;
  private _tttFadeStartTime: number = 0;
  private static readonly FADE_DURATION = 400; // ms for fade-out

  /** Source matrix for matrix_transform animation (identity by default). */
  private _srcMatrix: { a: number; b: number; c: number; d: number } = { a: 1, b: 0, c: 0, d: 1 };

  /** Index of the matrix being animated in matrix_transform mode. */
  private _activeMatrixIndex: number = 0;

  // ── Snapshot builders ─────────────────────────────────────

  private _empty2D(): LerpSnapshot2D {
    return {
      vectors: new Float64Array(0),
      matrices: new Float64Array(0),
      computedResults: new Float64Array(0),
      vectorCount: 0,
      matrixCount: 0,
      resultCount: 0,
    };
  }

  private _empty3D(): LerpSnapshot3D {
    return {
      vectors: new Float64Array(0),
      matrices: new Float64Array(0),
      computedResults: new Float64Array(0),
      vectorCount: 0,
      matrixCount: 0,
      resultCount: 0,
    };
  }

  // ── Mode ──────────────────────────────────────────────────

  set3D(is3D: boolean): void {
    this._is3D = is3D;
  }

  // ── Animation type ────────────────────────────────────────

  getAnimationType(): AnimationType {
    return this._animationType;
  }

  setAnimationType(type: AnimationType): void {
    this._animationType = type;
  }

  // ── 2D source/target ──────────────────────────────────────

  /** Set the source (pre-operation) snapshot for 2D. */
  setSource2D(vectors: Vector2D[], matrices: Matrix2x2[], results: ComputedResult[]): void {
    const s = this._src2D;
    s.vectors = ensureSize(s.vectors, vectors.length * 2);
    s.matrices = ensureSize(s.matrices, matrices.length * 4);
    s.computedResults = ensureSize(s.computedResults, results.length * 2);
    s.vectors.set(packVec2(vectors));
    s.matrices.set(packMat2(matrices));
    s.computedResults.set(packResults2D(results));
    s.vectorCount = vectors.length;
    s.matrixCount = matrices.length;
    s.resultCount = results.length;
  }

  /**
   * Set the target (post-operation) snapshot for 2D.
   * For the "origin → result" model, the source vectors are unchanged
   * and only the NEW result vector animates from origin.
   */
  setTarget2D(
    vectors: Vector2D[],
    matrices: Matrix2x2[],
    results: ComputedResult[],
    newResultIndex: number
  ): void {
    const tgt = this._tgt2D;
    tgt.vectors = ensureSize(tgt.vectors, vectors.length * 2);
    tgt.matrices = ensureSize(tgt.matrices, matrices.length * 4);
    tgt.computedResults = ensureSize(tgt.computedResults, results.length * 2);
    tgt.vectors.set(packVec2(vectors));
    tgt.matrices.set(packMat2(matrices));
    tgt.computedResults.set(packResults2D(results));
    tgt.vectorCount = vectors.length;
    tgt.matrixCount = matrices.length;
    tgt.resultCount = results.length;

    // Override the source snapshot's computed results so that the NEW
    // result starts at origin (0,0) while existing results stay at their
    // current positions. This implements the "origin → result" model.
    const src = this._src2D;
    src.computedResults = ensureSize(src.computedResults, results.length * 2);
    src.resultCount = results.length;

    // Copy existing results from target (they don't animate)
    for (let i = 0; i < results.length; i++) {
      if (i === newResultIndex) {
        // New result starts at origin
        src.computedResults[i * 2] = 0;
        src.computedResults[i * 2 + 1] = 0;
      } else {
        // Existing results stay at their current position
        src.computedResults[i * 2] = results[i].vector.x;
        src.computedResults[i * 2 + 1] = results[i].vector.y;
      }
    }

    // Also ensure source vectors/matrices match target (they don't animate)
    src.vectors = ensureSize(src.vectors, vectors.length * 2);
    src.matrices = ensureSize(src.matrices, matrices.length * 4);
    src.vectors.set(tgt.vectors);
    src.matrices.set(tgt.matrices);
    src.vectorCount = vectors.length;
    src.matrixCount = matrices.length;
  }

  // ── 3D source/target ──────────────────────────────────────

  setSource3D(vectors: Vector3D[], matrices: Matrix3x3[], results: ComputedResult3D[]): void {
    const s = this._src3D;
    s.vectors = ensureSize(s.vectors, vectors.length * 3);
    s.matrices = ensureSize(s.matrices, matrices.length * 9);
    s.computedResults = ensureSize(s.computedResults, results.length * 3);
    s.vectors.set(packVec3(vectors));
    s.matrices.set(packMat3(matrices));
    s.computedResults.set(packResults3D(results));
    s.vectorCount = vectors.length;
    s.matrixCount = matrices.length;
    s.resultCount = results.length;
  }

  setTarget3D(
    vectors: Vector3D[],
    matrices: Matrix3x3[],
    results: ComputedResult3D[],
    newResultIndex: number
  ): void {
    const tgt = this._tgt3D;
    tgt.vectors = ensureSize(tgt.vectors, vectors.length * 3);
    tgt.matrices = ensureSize(tgt.matrices, matrices.length * 9);
    tgt.computedResults = ensureSize(tgt.computedResults, results.length * 3);
    tgt.vectors.set(packVec3(vectors));
    tgt.matrices.set(packMat3(matrices));
    tgt.computedResults.set(packResults3D(results));
    tgt.vectorCount = vectors.length;
    tgt.matrixCount = matrices.length;
    tgt.resultCount = results.length;

    const src = this._src3D;
    src.computedResults = ensureSize(src.computedResults, results.length * 3);
    src.resultCount = results.length;

    for (let i = 0; i < results.length; i++) {
      if (i === newResultIndex) {
        src.computedResults[i * 3] = 0;
        src.computedResults[i * 3 + 1] = 0;
        src.computedResults[i * 3 + 2] = 0;
      } else {
        src.computedResults[i * 3] = results[i].vector.x;
        src.computedResults[i * 3 + 1] = results[i].vector.y;
        src.computedResults[i * 3 + 2] = results[i].vector.z;
      }
    }

    src.vectors = ensureSize(src.vectors, vectors.length * 3);
    src.matrices = ensureSize(src.matrices, matrices.length * 9);
    src.vectors.set(tgt.vectors);
    src.matrices.set(tgt.matrices);
    src.vectorCount = vectors.length;
    src.matrixCount = matrices.length;
  }

  // ── Compute ───────────────────────────────────────────────

  /**
   * Compute interpolated output for the given t.
   * Mutates internal output buffers in-place and returns them.
   * The returned arrays are stable references — do not store across frames.
   *
   * Animation-type aware:
   * - origin_to_result: standard lerp of computed results.
   * - tip_to_tail: same lerp for computed results (the resultant growth).
   *   The sliding Vector B is exposed via getExtraDrawables2D().
   * - matrix_transform: interpolates matrices from identity to target.
   */
  compute2D(): LerpSnapshot2D {
    const t = this._t;
    const out = this._out2D;
    const src = this._src2D;
    const tgt = this._tgt2D;

    // Ensure output buffers are sized
    out.vectors = ensureSize(out.vectors, tgt.vectors.length);
    out.matrices = ensureSize(out.matrices, tgt.matrices.length);
    out.computedResults = ensureSize(out.computedResults, tgt.computedResults.length);
    out.vectorCount = tgt.vectorCount;
    out.matrixCount = tgt.matrixCount;
    out.resultCount = tgt.resultCount;

    if (this._animationType === 'matrix_transform') {
      // Interpolate matrices from source → target
      // Source matrices may be identity (setMatrixTransformSource) or
      // previous values (setupMatrixChangeAnimation)
      lerpMat2(out.matrices, src.matrices, tgt.matrices, t);
      // Vectors don't animate in matrix_transform
      out.vectors.set(tgt.vectors);
      // Computed results interpolate (source may be set to original vector
      // position via setMatrixTransformResultSource for M·v sliding)
      lerpVec2(out.computedResults, src.computedResults, tgt.computedResults, t);
    } else {
      // origin_to_result and tip_to_tail: standard interpolation
      // Vectors and matrices don't animate (src == tgt)
      lerpVec2(out.vectors, src.vectors, tgt.vectors, t);
      lerpMat2(out.matrices, src.matrices, tgt.matrices, t);
      // Computed results animate from origin → final position
      lerpVec2(out.computedResults, src.computedResults, tgt.computedResults, t);
    }

    return out;
  }

  compute3D(): LerpSnapshot3D {
    const t = this._t;
    const out = this._out3D;
    const src = this._src3D;
    const tgt = this._tgt3D;

    out.vectors = ensureSize(out.vectors, tgt.vectors.length);
    out.matrices = ensureSize(out.matrices, tgt.matrices.length);
    out.computedResults = ensureSize(out.computedResults, tgt.computedResults.length);
    out.vectorCount = tgt.vectorCount;
    out.matrixCount = tgt.matrixCount;
    out.resultCount = tgt.resultCount;

    lerpVec3(out.vectors, src.vectors, tgt.vectors, t);
    lerpMat3(out.matrices, src.matrices, tgt.matrices, t);
    lerpVec3(out.computedResults, src.computedResults, tgt.computedResults, t);

    return out;
  }

  // ── Read interpolated data as plain objects (for sidebar) ──

  getInterpolatedResults2D(): { x: number; y: number }[] {
    const snap = this.compute2D();
    const results: { x: number; y: number }[] = [];
    for (let i = 0; i < snap.resultCount; i++) {
      results.push({
        x: snap.computedResults[i * 2],
        y: snap.computedResults[i * 2 + 1],
      });
    }
    return results;
  }

  getInterpolatedResults3D(): { x: number; y: number; z: number }[] {
    const snap = this.compute3D();
    const results: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < snap.resultCount; i++) {
      results.push({
        x: snap.computedResults[i * 3],
        y: snap.computedResults[i * 3 + 1],
        z: snap.computedResults[i * 3 + 2],
      });
    }
    return results;
  }

  // ── Extra drawables (transient visuals for the renderer) ───

  /**
   * Returns transient visual elements that should be drawn this frame.
   * For tip_to_tail: returns the sliding Vector B.
   * After the full animation completes (t=1, mode=idle), the sliding
   * vector fades out over FADE_DURATION ms, then is removed.
   */
  getExtraDrawables2D(): ExtraDrawable2D[] {
    if (this._animationType !== 'tip_to_tail') return [];
    if (!this._tttA || !this._tttB) return [];

    // If fully faded out, stop drawing and clear operands
    if (this._tttFade <= 0) {
      this._tttA = null;
      this._tttB = null;
      return [];
    }

    const sp = this._slideProgress;
    // Tail of sliding B = A * slideProgress (slides from origin to A's tip)
    const tail = {
      x: this._tttA.x * sp,
      y: this._tttA.y * sp,
    };
    // Head of sliding B = B + A * slideProgress
    const head = {
      x: this._tttB.x + this._tttA.x * sp,
      y: this._tttB.y + this._tttA.y * sp,
    };

    return [
      {
        tail,
        head,
        color: this._tttBColor,
        label: this._tttBLabel,
        dashed: false,
        opacity: this._tttFade,
      },
    ];
  }

  // ── Tip-to-tail setup ─────────────────────────────────────

  /** Store the two operand vectors for tip-to-tail animation. */
  setTipToTailOperands(
    a: { x: number; y: number },
    b: { x: number; y: number },
    bColor?: string,
    bLabel?: string
  ): void {
    this._tttA = { x: a.x, y: a.y };
    this._tttB = { x: b.x, y: b.y };
    this._tttBColor = bColor ?? '#4ECDC4';
    this._tttBLabel = bLabel ?? '';
    this._tttFade = 1; // Reset fade when new operands are set
  }

  /**
   * Start the tip-to-tail two-phase animation.
   * Phase 1 (animating_slide): _slideProgress 0→1, slider stays at t=0.
   * Phase 2 (animating): _t 0→1, resultant grows from origin.
   * Phase 3 (fade): after t=1 completes, sliding vector fades out.
   */
  startTipToTailAnimation(): void {
    this._slideProgress = 0;
    this._t = 0;
    this._mode = 'animating_slide';
    this._slideStartTime = performance.now();
    this._tttFade = 1; // Ensure fully visible at start
    // Prepare the growth phase so it's ready when the slide finishes
    this._animFromT = 0;
    this._animToT = 1;
  }

  // ── Matrix transform setup ────────────────────────────────

  /**
   * Set up matrix transform animation: the active matrix's source becomes identity,
   * target matrices stay as-is. Inactive matrices have source = target (no animation).
   * @param matrices The current matrices array
   * @param activeMatrixIndex The 0-based index of the matrix being animated
   */
  setMatrixTransformSource(matrices: Matrix2x2[], activeMatrixIndex: number = 0): void {
    this._activeMatrixIndex = activeMatrixIndex;
    const src = this._src2D;
    const tgt = this._tgt2D;
    src.matrices = ensureSize(src.matrices, matrices.length * 4);
    src.matrixCount = matrices.length;
    for (let i = 0; i < matrices.length; i++) {
      if (i === activeMatrixIndex) {
        // Active matrix: source = identity (animates identity → target)
        src.matrices[i * 4] = 1; // a = 1
        src.matrices[i * 4 + 1] = 0; // b = 0
        src.matrices[i * 4 + 2] = 0; // c = 0
        src.matrices[i * 4 + 3] = 1; // d = 1
      } else if (tgt.matrixCount > i) {
        // Inactive matrices: source = target (no visual change at any t)
        src.matrices[i * 4] = tgt.matrices[i * 4];
        src.matrices[i * 4 + 1] = tgt.matrices[i * 4 + 1];
        src.matrices[i * 4 + 2] = tgt.matrices[i * 4 + 2];
        src.matrices[i * 4 + 3] = tgt.matrices[i * 4 + 3];
      } else {
        // Fallback: target not yet populated, pack identity
        src.matrices[i * 4] = 1;
        src.matrices[i * 4 + 1] = 0;
        src.matrices[i * 4 + 2] = 0;
        src.matrices[i * 4 + 3] = 1;
      }
    }
  }

  /**
   * Set up a matrix-only animation when the user changes a matrix value in the card.
   * Source = previous matrix state, target = new matrix state.
   * Also sets vectors and computed results with source = target (no movement).
   * This allows the transformed grid to smoothly animate between matrix states.
   */
  setupMatrixChangeAnimation(
    vectors: Vector2D[],
    prevMatrices: Matrix2x2[],
    newMatrices: Matrix2x2[],
    computedResults: ComputedResult[],
    activeMatrixIndex: number = 0
  ): void {
    this.flush();
    this._activeMatrixIndex = activeMatrixIndex;
    const src = this._src2D;
    const tgt = this._tgt2D;

    // Pack vectors (source = target, don't animate)
    src.vectors = ensureSize(src.vectors, vectors.length * 2);
    tgt.vectors = ensureSize(tgt.vectors, vectors.length * 2);
    src.vectors.set(packVec2(vectors));
    tgt.vectors.set(packVec2(vectors));
    src.vectorCount = vectors.length;
    tgt.vectorCount = vectors.length;

    // Pack source matrices from previous values
    src.matrices = ensureSize(src.matrices, prevMatrices.length * 4);
    src.matrixCount = prevMatrices.length;
    for (let i = 0; i < prevMatrices.length; i++) {
      src.matrices[i * 4] = prevMatrices[i].a;
      src.matrices[i * 4 + 1] = prevMatrices[i].b;
      src.matrices[i * 4 + 2] = prevMatrices[i].c;
      src.matrices[i * 4 + 3] = prevMatrices[i].d;
    }

    // Pack target matrices from new values
    tgt.matrices = ensureSize(tgt.matrices, newMatrices.length * 4);
    tgt.matrixCount = newMatrices.length;
    for (let i = 0; i < newMatrices.length; i++) {
      tgt.matrices[i * 4] = newMatrices[i].a;
      tgt.matrices[i * 4 + 1] = newMatrices[i].b;
      tgt.matrices[i * 4 + 2] = newMatrices[i].c;
      tgt.matrices[i * 4 + 3] = newMatrices[i].d;
    }

    // Pack computed results (source = target, don't animate)
    src.computedResults = ensureSize(src.computedResults, computedResults.length * 2);
    tgt.computedResults = ensureSize(tgt.computedResults, computedResults.length * 2);
    src.computedResults.set(packResults2D(computedResults));
    tgt.computedResults.set(packResults2D(computedResults));
    src.resultCount = computedResults.length;
    tgt.resultCount = computedResults.length;
  }

  /** Get the index of the matrix currently being animated in matrix_transform mode. */
  getActiveMatrixIndex(): number {
    return this._activeMatrixIndex;
  }

  /**
   * Override the source position of the new computed result for matrix_transform
   * animation. Instead of starting at origin (0,0), the result starts at the
   * original vector position — so M·v slides from v to M·v.
   */
  setMatrixTransformResultSource(
    newResultIndex: number,
    originalVector: { x: number; y: number }
  ): void {
    const src = this._src2D;
    if (newResultIndex < src.resultCount) {
      src.computedResults[newResultIndex * 2] = originalVector.x;
      src.computedResults[newResultIndex * 2 + 1] = originalVector.y;
    }
  }
  // ── Animation control ─────────────────────────────────────

  /** Start animating t from 0 → 1 over duration ms. */
  startAnimation(): void {
    this._t = 0;
    this._mode = 'animating';
    this._animFromT = 0;
    this._animToT = 1;
    this._animStartTime = performance.now();
  }

  /** Start animating t from current value → 0 over duration ms. */
  rewindAnimation(): void {
    // If in slide phase, rewind the slide too
    if (this._mode === 'animating_slide') {
      this._slideProgress = 0;
    }
    this._mode = 'animating';
    this._animFromT = this._t;
    this._animToT = 0;
    this._animStartTime = performance.now();
  }

  /** Pause animation — freeze t at current value, switch to manual mode. */
  pauseAnimation(): void {
    if (this._mode === 'animating_slide') {
      // Pause during slide phase — stay in manual with current slide progress
      this._mode = 'manual';
      return;
    }
    this._mode = this._t === 1 ? 'idle' : 'manual';
  }

  setT(globalProgress: number): void {
    globalProgress = Math.max(0, Math.min(1, globalProgress));

    if (this._animationType === 'tip_to_tail') {
      if (globalProgress <= 0.5) {
        // First half: slide phase (0 -> 1), growth phase is 0
        this._slideProgress = globalProgress * 2;
        this._t = 0;
      } else {
        // Second half: slide phase is done, growth phase (0 -> 1)
        this._slideProgress = 1;
        this._t = (globalProgress - 0.5) * 2;
      }
    } else {
      this._t = globalProgress;
    }

    if (globalProgress === 1) {
      this._mode = 'idle';
      // Trigger fade-out for tip-to-tail sliding vector when scrubbed to completion
      if (
        this._animationType === 'tip_to_tail' &&
        this._tttA &&
        this._tttB &&
        this._tttFade === 1
      ) {
        this._tttFadeStartTime = performance.now();
        this._tttFade = 0.99;
      }
    } else {
      this._mode = 'manual';
      // If scrubbing away from 1, cancel any in-progress fade and restore visibility
      if (this._tttFade < 1 && this._tttFade > 0) {
        this._tttFade = 1;
      }
    }

    // Notify renderers to wake up from idle loops
    this.onScrub?.();
  }

  getT(): number {
    if (this._animationType === 'tip_to_tail') {
      return this._slideProgress * 0.5 + this._t * 0.5;
    }
    return this._t;
  }

  getMode(): LerpMode {
    return this._mode;
  }

  getSlideProgress(): number {
    return this._slideProgress;
  }

  /** Force the slide phase to complete (used when user scrubs during tip-to-tail). */
  completeSlide(): void {
    this._slideProgress = 1;
  }

  setDuration(ms: number): void {
    this._duration = ms;
  }

  /**
   * Advance animation by one frame. Call from rAF loop.
   * Returns true if animation is still in progress.
   *
   * Handles three phases:
   * - animating_slide: advances _slideProgress from 0→1, then
   * seamlessly transitions to animating _t from 0→1.
   * - animating: advances _t using ease-out cubic.
   * - fade-out (idle + tttFade < 1): fades the sliding vector out.
   */
  tick(): boolean {
    // ── Fade-out phase (after animation completes) ──────────
    if (this._mode === 'idle' && this._tttFade > 0 && this._tttFade < 1) {
      const elapsed = performance.now() - this._tttFadeStartTime;
      const progress = Math.min(elapsed / LerpEngine.FADE_DURATION, 1);
      this._tttFade = 1 - progress;
      if (progress >= 1) {
        this._tttFade = 0;
        return false; // Fade complete
      }
      return true;
    }

    // ── Slide phase ──────────────────────────────────────────
    if (this._mode === 'animating_slide') {
      const now = performance.now();
      const elapsed = now - this._slideStartTime;
      const slideDuration = this._duration * 0.5; // slide takes half the total duration
      const progress = Math.min(elapsed / slideDuration, 1);
      // Smoothstep ease-in-out: slow start, fast middle, slow end
      const eased = progress * progress * (3 - 2 * progress);

      this._slideProgress = eased;

      if (progress >= 1) {
        // Slide complete — transition to growth phase
        this._slideProgress = 1;
        this._mode = 'animating';
        this._animFromT = 0;
        this._animToT = 1;
        this._animStartTime = now;
        return true; // still animating
      }

      return true;
    }

    // ── Growth phase (standard animation) ────────────────────
    if (this._mode !== 'animating') return false;

    const now = performance.now();
    const elapsed = now - this._animStartTime;

    const range = this._animToT - this._animFromT;
    const absRange = Math.abs(range);
    if (absRange < 1e-10) {
      this._t = this._animToT;
      this._mode = 'idle';
      return false;
    }

    const adjustedDuration = this._duration * absRange;
    const progress = Math.min(elapsed / adjustedDuration, 1);

    // Smoothstep ease-in-out: slow start, fast middle, slow end
    const eased = progress * progress * (3 - 2 * progress);

    this._t = this._animFromT + range * eased;

    if (progress >= 1) {
      this._t = this._animToT;
      // If tip-to-tail animation just completed (t→1), start fade-out
      if (
        this._animToT === 1 &&
        this._animationType === 'tip_to_tail' &&
        this._tttA &&
        this._tttB
      ) {
        this._mode = 'idle';
        this._tttFadeStartTime = performance.now();
        this._tttFade = 0.99; // Trigger fade (will be driven by tick calls)
        return true; // Keep ticking to drive fade-out
      }
      this._mode = this._animToT === 1 ? 'idle' : 'manual';
      return false;
    }

    return true;
  }

  /** Reset engine to idle state at t=1. */
  reset(): void {
    this._t = 1;
    this._slideProgress = 0;
    this._mode = 'idle';
    this._tttFade = 0;
    this._tttA = null;
    this._tttB = null;
  }

  /** Fully clear snapshot state and reset animation. Called before setting up a new animation. */
  flush(): void {
    this._src2D = this._empty2D();
    this._tgt2D = this._empty2D();
    this._src3D = this._empty3D();
    this._tgt3D = this._empty3D();
    this._activeMatrixIndex = 0;
    this._t = 1;
    this._slideProgress = 0;
    this._mode = 'idle';
    this._tttFade = 0;
    this._tttA = null;
    this._tttB = null;
    this._resultMeta2D = [];
    this._resultMeta3D = [];
  }

  /** Check if engine has a target snapshot (i.e., an operation has been set up). */
  hasTarget(): boolean {
    if (this._is3D) {
      return this._tgt3D.resultCount > 0 || this._tgt3D.matrixCount > 0;
    }
    return this._tgt2D.resultCount > 0 || this._tgt2D.matrixCount > 0;
  }
}
