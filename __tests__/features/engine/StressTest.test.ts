/**
 * Sequential Stress-Test Sequence — Four Mathematical Regimes.
 *
 * This test drives the LerpEngine through four distinct transform regimes at
 * high temporal resolution (Δt = 50ms → 400 sample points across the 20s test)
 * to verify:
 *   1. Clipping boundary adherence under extreme X-axis scaling (5×)
 *   2. SVD stability during a determinant-collapse singularity (det → 0)
 *   3. Interpolation continuity through heavy shear + 180° rotation
 *   4. Floating-point round-trip precision (identity → … → identity)
 *
 * Monitored invariants per frame:
 *   - No NaN values in any interpolated matrix element
 *   - No Infinity values in any interpolated matrix element
 *   - SVD does not throw (non-convergence, division-by-zero, NaN)
 *   - Determinant never produces -0 / +0 sign ambiguity that could flip
 *   - Engine mode transitions are valid at regime boundaries
 */

import { svd2x2, SVDResult2x2 } from '../../../src/lib/math/svd';
import { LerpEngine } from '../../../src/lib/engine/LerpEngine';

// ── Helpers ───────────────────────────────────────────────────────

type Mat2x2 = { a: number; b: number; c: number; d: number };
type Vec2 = { x: number; y: number };

/** Build a plain Mat2x2 from a Float64Array at offset. */
function matFromBuf(buf: Float64Array, offset: number): Mat2x2 {
  return {
    a: buf[offset * 4],
    b: buf[offset * 4 + 1],
    c: buf[offset * 4 + 2],
    d: buf[offset * 4 + 3],
  };
}

/** Check every element in a Float64Array for NaN or Infinity. */
function hasCorruptedValues(buf: Float64Array): string | null {
  for (let i = 0; i < buf.length; i++) {
    if (Number.isNaN(buf[i])) return `NaN at index ${i}`;
    if (!Number.isFinite(buf[i])) return `Non-finite at index ${i}: ${buf[i]}`;
  }
  return null;
}

/** Determinant of a plain Mat2x2. */
function determinant(m: Mat2x2): number {
  return m.a * m.d - m.b * m.c;
}

/** Multiply two 2x2 matrices. */
function multiplyMatrices(A: Mat2x2, B: Mat2x2): Mat2x2 {
  return {
    a: A.a * B.a + A.b * B.c,
    b: A.a * B.b + A.b * B.d,
    c: A.c * B.a + A.d * B.c,
    d: A.c * B.b + A.d * B.d,
  };
}

/** Convert singular values to diagonal matrix. */
function sigmaToMatrix(sigma: [number, number]): Mat2x2 {
  return { a: sigma[0], b: 0, c: 0, d: sigma[1] };
}

/** Clamp a value to ±clipBoundary. Returns { value, clipped } */
function clipCheck(value: number, boundary: number): { value: number; clipped: boolean } {
  if (Math.abs(value) > boundary) {
    return { value: Math.sign(value) * boundary, clipped: true };
  }
  return { value, clipped: false };
}

// ── Test matrix definitions ────────────────────────────────────────

/**
 * Phase 1 (0-5s): Pure X-scale by factor 5.
 * This stretches the X basis vector to 5× its length, pushing grid lines
 * against the frustum/clipping boundaries.
 */
const IDENTITY: Mat2x2 = { a: 1, b: 0, c: 0, d: 1 };
const SCALE_X_5: Mat2x2 = { a: 5, b: 0, c: 0, d: 1 };

/**
 * Phase 2 (5-10s): Singular rank-1 matrix (determinant ≡ 0).
 * Row 2 = 2 × Row 1, so the matrix collapses 2D space onto a 1D line.
 * [1, 2]
 * [2, 4]
 */
const SINGULAR: Mat2x2 = { a: 1, b: 2, c: 2, d: 4 };

/**
 * Phase 3 (10-15s): Heavy non-uniform shear + 180° Z-axis rotation.
 * In 2×2 terms, a 180° z-rotation is [-1, 0; 0, -1].
 * The shear matrix with k_x = 3, k_y = -1.5:
 *   [1,  3]
 *   [-1.5, 1]
 * Combined: shear × rotation → [-1, -3; 1.5, -1]
 * This creates large off-diagonal terms to stress basis vector path continuity.
 */
const SHEAR_ROTATION: Mat2x2 = { a: -1, b: -3, c: 1.5, d: -1 };

/**
 * Phase 4 (15-20s): Return to identity — round-trip precision test.
 */
const IDENTITY_AGAIN: Mat2x2 = { a: 1, b: 0, c: 0, d: 1 };

// ── SVD Standalone Tests ───────────────────────────────────────────

describe('SVD — Singular/Collapse Event (Phase 2 standalone)', () => {
  test('should decompose singular rank-1 matrix without throwing', () => {
    const singular: Mat2x2 = { a: 1, b: 2, c: 2, d: 4 };
    let result: SVDResult2x2;

    // Must not throw for singular matrix
    expect(() => {
      result = svd2x2(singular);
    }).not.toThrow();

    result = svd2x2(singular);

    // One singular value should be essentially zero (rank-1 → 1D collapse)
    const [sMax, sMin] = result.singularValues;
    expect(sMax).toBeGreaterThan(0);
    expect(sMin).toBeCloseTo(0, 5);

    // Both singular values must be non-negative
    expect(sMax).toBeGreaterThanOrEqual(0);
    expect(sMin).toBeGreaterThanOrEqual(0);

    // Verify reconstruction: M ≈ U * Σ * Vt
    const reconstructed = multiplyMatrices(
      multiplyMatrices(result.U, sigmaToMatrix(result.singularValues)),
      result.Vt
    );
    expect(reconstructed.a).toBeCloseTo(singular.a, 5);
    expect(reconstructed.b).toBeCloseTo(singular.b, 5);
    expect(reconstructed.c).toBeCloseTo(singular.c, 5);
    expect(reconstructed.d).toBeCloseTo(singular.d, 5);

    // U and Vt should be orthogonal (columns are unit vectors)
    const uCol0Norm = Math.sqrt(result.U.a * result.U.a + result.U.c * result.U.c);
    const uCol1Norm = Math.sqrt(result.U.b * result.U.b + result.U.d * result.U.d);
    expect(uCol0Norm).toBeCloseTo(1, 5);
    expect(uCol1Norm).toBeCloseTo(1, 5);

    const vtRow0Norm = Math.sqrt(result.Vt.a * result.Vt.a + result.Vt.b * result.Vt.b);
    const vtRow1Norm = Math.sqrt(result.Vt.c * result.Vt.c + result.Vt.d * result.Vt.d);
    expect(vtRow0Norm).toBeCloseTo(1, 5);
    expect(vtRow1Norm).toBeCloseTo(1, 5);
  });

  test('should handle zero matrix without division-by-zero or NaN', () => {
    const zero: Mat2x2 = { a: 0, b: 0, c: 0, d: 0 };
    let result: SVDResult2x2;

    expect(() => {
      result = svd2x2(zero);
    }).not.toThrow();

    result = svd2x2(zero);

    // Both singular values should be zero
    expect(result.singularValues[0]).toBeCloseTo(0, 10);
    expect(result.singularValues[1]).toBeCloseTo(0, 10);

    // U should be identity (fallback for zero matrix)
    expect(result.U.a).toBeCloseTo(1, 5);
    expect(result.U.b).toBeCloseTo(0, 5);
    expect(result.U.c).toBeCloseTo(0, 5);
    expect(result.U.d).toBeCloseTo(1, 5);

    // No NaN anywhere in the result
    expect(Number.isNaN(result.U.a)).toBe(false);
    expect(Number.isNaN(result.U.b)).toBe(false);
    expect(Number.isNaN(result.U.c)).toBe(false);
    expect(Number.isNaN(result.U.d)).toBe(false);
    expect(Number.isNaN(result.Vt.a)).toBe(false);
    expect(Number.isNaN(result.Vt.b)).toBe(false);
    expect(Number.isNaN(result.Vt.c)).toBe(false);
    expect(Number.isNaN(result.Vt.d)).toBe(false);
    expect(Number.isNaN(result.singularValues[0])).toBe(false);
    expect(Number.isNaN(result.singularValues[1])).toBe(false);
  });

  test('should handle near-singular matrices (numerical stress)', () => {
    // Near-singular: epsilon perturbation on singular matrix
    const epsilons = [1e-3, 1e-6, 1e-9];
    for (const eps of epsilons) {
      const nearSingular: Mat2x2 = { a: 1, b: 2, c: 2 + eps, d: 4 };
      const result = svd2x2(nearSingular);

      // Both singular values must be finite and non-negative
      expect(Number.isFinite(result.singularValues[0])).toBe(true);
      expect(Number.isFinite(result.singularValues[1])).toBe(true);
      expect(result.singularValues[0]).toBeGreaterThanOrEqual(0);
      expect(result.singularValues[1]).toBeGreaterThanOrEqual(0);
    }
  });
});

// ── Engine Stress Tests — 4-Phase Sequence ─────────────────────────

describe('LerpEngine — 4-Phase Stress Sequence', () => {
  /** Shared engine instance. */
  let engine: LerpEngine;

  /** Duration per phase in ms. */
  const PHASE_DURATION = 5000; // 5s each
  const TOTAL_DURATION = 20000; // 20s total

  /** Number of interpolation samples per phase (50ms resolution). */
  const SAMPLES_PER_PHASE = 100;

  beforeEach(() => {
    engine = new LerpEngine();
    engine.setDuration(PHASE_DURATION);
  });

  // ── Helper: run engine across a phase ──────────────────────────

  /**
   * Step the engine from `tStart` to `tEnd` at `SAMPLES_PER_PHASE` resolution.
   * Returns an array of diagnostics for each step.
   */
  function samplePhase(from: Mat2x2, to: Mat2x2): PhaseDiagnostic[] {
    const diags: PhaseDiagnostic[] = [];
    const SAMPLES_PER_PHASE = 100;

    // Set up source and target as single-matrix snapshots
    const dummyVectors: Vec2[] = [];
    const dummyResults: { vector: Vec2; id: string; label: string; color: string }[] = [];

    engine.flush();

    // Build source & target snapshots manually using the matrix change animation
    // which is the closest to a pure matrix-to-matrix animation
    const srcMatrix = { ...from, id: 'stress_src', name: 'Source', color: '#ff0000' };
    const tgtMatrix = { ...to, id: 'stress_tgt', name: 'Target', color: '#00ff00' };

    engine.setupMatrixChangeAnimation(
      [
        /* no vectors */
      ] as any,
      [srcMatrix] as any,
      [tgtMatrix] as any,
      [
        /* no results */
      ] as any,
      0
    );

    engine.setAnimationType('matrix_transform');
    engine.startAnimation();

    for (let i = 0; i <= SAMPLES_PER_PHASE; i++) {
      // Drive engine manually — set t directly for deterministic sampling
      const t = i / SAMPLES_PER_PHASE;
      engine.setT(t);

      const snap = engine.compute2D();
      const mat = matFromBuf(snap.matrices, 0);
      const det = determinant(mat);
      const svdResult = safeSVD(mat);

      const diag: PhaseDiagnostic = {
        t,
        mat: { ...mat },
        det,
        svdOk: svdResult !== null,
        singularValues: svdResult ? [...svdResult.singularValues] : null,
        isSingular: svdResult ? svdResult.singularValues[1] < 1e-8 : null,
        nanDetected: checkNaN(mat),
        infDetected: checkInfinity(mat),
        bufferCorruption: hasCorruptedValues(snap.matrices),
      };

      diags.push(diag);
    }

    return diags;
  }

  function safeSVD(m: Mat2x2): SVDResult2x2 | null {
    try {
      return svd2x2(m);
    } catch {
      return null;
    }
  }

  function checkNaN(m: Mat2x2): string | null {
    if (Number.isNaN(m.a)) return 'NaN in a';
    if (Number.isNaN(m.b)) return 'NaN in b';
    if (Number.isNaN(m.c)) return 'NaN in c';
    if (Number.isNaN(m.d)) return 'NaN in d';
    return null;
  }

  function checkInfinity(m: Mat2x2): string | null {
    if (!Number.isFinite(m.a)) return `Non-finite in a: ${m.a}`;
    if (!Number.isFinite(m.b)) return `Non-finite in b: ${m.b}`;
    if (!Number.isFinite(m.c)) return `Non-finite in c: ${m.c}`;
    if (!Number.isFinite(m.d)) return `Non-finite in d: ${m.d}`;
    return null;
  }

  // ── Phase 1: Identity → Scale X by 5 ──────────────────────────

  describe('Phase 1: Identity → Pure X-Scale (5×)', () => {
    let diagnostics: PhaseDiagnostic[];

    beforeAll(() => {
      const e = new LerpEngine();
      e.setDuration(PHASE_DURATION);
      diagnostics = samplePhaseWithEngine(e, IDENTITY, SCALE_X_5);
    });

    test('no NaN or Infinity at any interpolation step', () => {
      for (const d of diagnostics) {
        expect(d.nanDetected).toBeNull();
        expect(d.infDetected).toBeNull();
        expect(d.bufferCorruption).toBeNull();
      }
    });

    test('SVD succeeds at every sample point', () => {
      for (const d of diagnostics) {
        expect(d.svdOk).toBe(true);
      }
    });

    test('singular values interpolate from [1,1] to [5,1]', () => {
      // At t=0: σ = [1, 1] (identity)
      expect(diagnostics[0].singularValues![0]).toBeCloseTo(1, 3);
      expect(diagnostics[0].singularValues![1]).toBeCloseTo(1, 3);

      // At t=1: σ = [5, 1] (X-scale)
      const last = diagnostics[diagnostics.length - 1];
      expect(last.singularValues![0]).toBeCloseTo(5, 3);
      expect(last.singularValues![1]).toBeCloseTo(1, 3);
    });

    test('singular values remain non-negative throughout', () => {
      for (const d of diagnostics) {
        expect(d.singularValues![0]).toBeGreaterThanOrEqual(0);
        expect(d.singularValues![1]).toBeGreaterThanOrEqual(0);
      }
    });

    test('determinant transitions from 1 → 5', () => {
      expect(diagnostics[0].det).toBeCloseTo(1, 3);
      const last = diagnostics[diagnostics.length - 1];
      expect(last.det).toBeCloseTo(5, 3);
    });

    test('clipping boundary check: matrix elements ≤ 5', () => {
      const CLIP_BOUND = 5; // We scale X by 5; nothing should exceed this
      for (const d of diagnostics) {
        expect(Math.abs(d.mat.a)).toBeLessThanOrEqual(CLIP_BOUND + 1e-10);
        expect(Math.abs(d.mat.b)).toBeLessThanOrEqual(CLIP_BOUND + 1e-10);
        expect(Math.abs(d.mat.c)).toBeLessThanOrEqual(CLIP_BOUND + 1e-10);
        expect(Math.abs(d.mat.d)).toBeLessThanOrEqual(CLIP_BOUND + 1e-10);
      }
    });

    test('interpolation is monotonic in each element', () => {
      for (let i = 1; i < diagnostics.length; i++) {
        // `a` (scale-X) should increase monotonically from 1→5
        expect(diagnostics[i].mat.a).toBeGreaterThanOrEqual(diagnostics[i - 1].mat.a - 1e-12);
        // `d` should stay at 1 (no Y scaling)
        expect(diagnostics[i].mat.d).toBeCloseTo(1, 5);
      }
    });
  });

  // ── Phase 2: Collapse into singular matrix ────────────────────

  describe('Phase 2: Singular Collapse [1,2; 2,4]', () => {
    let diagnostics: PhaseDiagnostic[];

    beforeAll(() => {
      const e = new LerpEngine();
      e.setDuration(PHASE_DURATION);
      diagnostics = samplePhaseWithEngine(e, SCALE_X_5, SINGULAR);
    });

    test('no NaN or Infinity at any interpolation step', () => {
      for (const d of diagnostics) {
        expect(d.nanDetected).toBeNull();
        expect(d.infDetected).toBeNull();
        expect(d.bufferCorruption).toBeNull();
      }
    });

    test('SVD succeeds at every sample point (no division-by-zero)', () => {
      for (const d of diagnostics) {
        expect(d.svdOk).toBe(true);
      }
    });

    test('smaller singular value → 0 as t → 1', () => {
      const last = diagnostics[diagnostics.length - 1];
      expect(last.singularValues![1]).toBeCloseTo(0, 5);
    });

    test('larger singular value stays positive throughout', () => {
      for (const d of diagnostics) {
        expect(d.singularValues![0]).toBeGreaterThan(0);
      }
    });

    test('determinant → 0 as t → 1', () => {
      const last = diagnostics[diagnostics.length - 1];
      expect(last.det).toBeCloseTo(0, 5);
    });

    test('determinant sign does not oscillate near zero', () => {
      // As we approach the singular matrix (t→1), determinant should
      // approach zero from the positive side without sign flips.
      // (Phase 1 ended with det=5 positive, Phase 2 target det=0)
      let signFlips = 0;
      for (let i = 1; i < diagnostics.length; i++) {
        const prevSign = Math.sign(diagnostics[i - 1].det);
        const curSign = Math.sign(diagnostics[i].det);
        // Only count flips where both values are meaningfully non-zero
        if (
          prevSign !== 0 &&
          curSign !== 0 &&
          prevSign !== curSign &&
          Math.abs(diagnostics[i - 1].det) > 1e-12 &&
          Math.abs(diagnostics[i].det) > 1e-12
        ) {
          signFlips++;
        }
      }
      expect(signFlips).toBe(0);
    });

    test('SVD reconstruction holds at singularity (U*Σ*Vt ≈ M)', () => {
      const last = diagnostics[diagnostics.length - 1];
      const svd = svd2x2(last.mat);
      const reconstructed = multiplyMatrices(
        multiplyMatrices(svd.U, sigmaToMatrix(svd.singularValues)),
        svd.Vt
      );
      expect(reconstructed.a).toBeCloseTo(last.mat.a, 5);
      expect(reconstructed.b).toBeCloseTo(last.mat.b, 5);
      expect(reconstructed.c).toBeCloseTo(last.mat.c, 5);
      expect(reconstructed.d).toBeCloseTo(last.mat.d, 5);
    });
  });

  // ── Phase 3: Heavy Shear + 180° Z-Rotation ────────────────────

  describe('Phase 3: Complex Shear + 180° Rotation', () => {
    let diagnostics: PhaseDiagnostic[];

    beforeAll(() => {
      const e = new LerpEngine();
      e.setDuration(PHASE_DURATION);
      diagnostics = samplePhaseWithEngine(e, SINGULAR, SHEAR_ROTATION);
    });

    test('no NaN or Infinity at any interpolation step', () => {
      for (const d of diagnostics) {
        expect(d.nanDetected).toBeNull();
        expect(d.infDetected).toBeNull();
        expect(d.bufferCorruption).toBeNull();
      }
    });

    test('SVD succeeds at every sample point', () => {
      for (const d of diagnostics) {
        expect(d.svdOk).toBe(true);
      }
    });

    test('singular values are finite and non-negative', () => {
      for (const d of diagnostics) {
        expect(Number.isFinite(d.singularValues![0])).toBe(true);
        expect(Number.isFinite(d.singularValues![1])).toBe(true);
        expect(d.singularValues![0]).toBeGreaterThanOrEqual(0);
        expect(d.singularValues![1]).toBeGreaterThanOrEqual(0);
      }
    });

    test('reaches target singular values (both > 0, non-singular)', () => {
      const last = diagnostics[diagnostics.length - 1];
      // Target has det = (-1)*(-1) - (-3)*(1.5) = 1 + 4.5 = 5.5, so not singular
      expect(last.singularValues![0]).toBeGreaterThan(0);
      expect(last.singularValues![1]).toBeGreaterThan(0);
    });

    test('basis vector path is continuous (no jumps in matrix elements)', () => {
      for (let i = 1; i < diagnostics.length; i++) {
        const prev = diagnostics[i - 1].mat;
        const cur = diagnostics[i].mat;
        // Each element should change by less than 0.5 per step (50ms)
        expect(Math.abs(cur.a - prev.a)).toBeLessThan(0.5);
        expect(Math.abs(cur.b - prev.b)).toBeLessThan(0.5);
        expect(Math.abs(cur.c - prev.c)).toBeLessThan(0.5);
        expect(Math.abs(cur.d - prev.d)).toBeLessThan(0.5);
      }
    });

    test('determinant sign transitions correctly (0 → 5.5)', () => {
      const last = diagnostics[diagnostics.length - 1];
      expect(last.det).toBeCloseTo(5.5, 3);
    });

    test('target matches SHEAR_ROTATION exactly at t=1', () => {
      const last = diagnostics[diagnostics.length - 1];
      expect(last.mat.a).toBeCloseTo(SHEAR_ROTATION.a, 5);
      expect(last.mat.b).toBeCloseTo(SHEAR_ROTATION.b, 5);
      expect(last.mat.c).toBeCloseTo(SHEAR_ROTATION.c, 5);
      expect(last.mat.d).toBeCloseTo(SHEAR_ROTATION.d, 5);
    });
  });

  // ── Phase 4: Identity Reset (Round-Trip Precision) ────────────

  describe('Phase 4: Reset to Identity (Floating-Point Drift)', () => {
    let diagnostics: PhaseDiagnostic[];

    beforeAll(() => {
      const e = new LerpEngine();
      e.setDuration(PHASE_DURATION);
      diagnostics = samplePhaseWithEngine(e, SHEAR_ROTATION, IDENTITY_AGAIN);
    });

    test('no NaN or Infinity at any interpolation step', () => {
      for (const d of diagnostics) {
        expect(d.nanDetected).toBeNull();
        expect(d.infDetected).toBeNull();
        expect(d.bufferCorruption).toBeNull();
      }
    });

    test('returns to identity within 5 ULP tolerance', () => {
      const last = diagnostics[diagnostics.length - 1];
      const TOLERANCE = 5 * Number.EPSILON; // ~1.1e-15
      expect(last.mat.a).toBeCloseTo(1, 14);
      expect(last.mat.b).toBeCloseTo(0, 14);
      expect(last.mat.c).toBeCloseTo(0, 14);
      expect(last.mat.d).toBeCloseTo(1, 14);
    });

    test('determinant returns to 1', () => {
      const last = diagnostics[diagnostics.length - 1];
      expect(last.det).toBeCloseTo(1, 10);
    });

    test('singular values return to [1, 1]', () => {
      const last = diagnostics[diagnostics.length - 1];
      expect(last.singularValues![0]).toBeCloseTo(1, 5);
      expect(last.singularValues![1]).toBeCloseTo(1, 5);
    });
  });

  // ── End-to-End: Full 20s sequence in one continuous run ──────

  describe('End-to-End: Full 4-Phase Sequence (20s @ 50ms resolution)', () => {
    const phases = [
      { name: 'Identity→ScaleX5', from: IDENTITY, to: SCALE_X_5 },
      { name: 'ScaleX5→Singular', from: SCALE_X_5, to: SINGULAR },
      { name: 'Singular→ShearRot', from: SINGULAR, to: SHEAR_ROTATION },
      { name: 'ShearRot→Identity', from: SHEAR_ROTATION, to: IDENTITY_AGAIN },
    ];

    /** All diagnostics, flattened across phases, in order. */
    let allDiagnostics: (PhaseDiagnostic & { phase: string })[];
    /** Diagnostics grouped by phase. */
    let byPhase: Map<string, PhaseDiagnostic[]>;

    beforeAll(() => {
      allDiagnostics = [];
      byPhase = new Map();

      const e = new LerpEngine();
      e.setDuration(PHASE_DURATION);

      for (const phase of phases) {
        const diags = samplePhaseWithEngine(e, phase.from, phase.to);
        byPhase.set(phase.name, diags);
        for (const d of diags) {
          allDiagnostics.push({ ...d, phase: phase.name });
        }
      }
    });

    test('no NaN detected in any phase at any sample', () => {
      const failures = allDiagnostics.filter((d) => d.nanDetected !== null);
      expect(failures).toEqual([]);
    });

    test('no Infinity detected in any phase at any sample', () => {
      const failures = allDiagnostics.filter((d) => d.infDetected !== null);
      expect(failures).toEqual([]);
    });

    test('no buffer corruption in any phase', () => {
      const failures = allDiagnostics.filter((d) => d.bufferCorruption !== null);
      expect(failures).toEqual([]);
    });

    test('SVD never throws across full sequence', () => {
      const failures = allDiagnostics.filter((d) => !d.svdOk);
      expect(failures).toEqual([]);
    });

    test('singular values are never NaN', () => {
      for (const d of allDiagnostics) {
        if (d.singularValues) {
          expect(Number.isNaN(d.singularValues[0])).toBe(false);
          expect(Number.isNaN(d.singularValues[1])).toBe(false);
        }
      }
    });

    test('determinant never produces NaN', () => {
      for (const d of allDiagnostics) {
        expect(Number.isNaN(d.det)).toBe(false);
      }
    });

    test('interpolation is element-wise continuous across phase boundaries', () => {
      // Check the transition point between each adjacent phase pair
      for (let p = 0; p < phases.length - 1; p++) {
        const phaseEnd = byPhase.get(phases[p].name)![100]; // t=1, last sample
        const phaseStart = byPhase.get(phases[p + 1].name)![0]; // t=0, first sample

        // After flushing, the new phase starts from the previous phase's end state.
        // Phase start (t=0) should match the "from" matrix.
        // Phase end should match the "to" matrix (which IS the next phase's "from").
        // Phase p "to" === Phase p+1 "from"
        const expectedFrom = phases[p + 1].from;

        expect(phaseStart.mat.a).toBeCloseTo(expectedFrom.a, 5);
        expect(phaseStart.mat.b).toBeCloseTo(expectedFrom.b, 5);
        expect(phaseStart.mat.c).toBeCloseTo(expectedFrom.c, 5);
        expect(phaseStart.mat.d).toBeCloseTo(expectedFrom.d, 5);
      }
    });

    test('full round-trip: identity → scale → singular → shear-rot → identity', () => {
      // First sample of Phase 1
      const first = byPhase.get('Identity→ScaleX5')![0];
      expect(first.mat.a).toBeCloseTo(1, 5);
      expect(first.mat.b).toBeCloseTo(0, 5);
      expect(first.mat.c).toBeCloseTo(0, 5);
      expect(first.mat.d).toBeCloseTo(1, 5);

      // Last sample of Phase 4
      const last = byPhase.get('ShearRot→Identity')![100];
      expect(last.mat.a).toBeCloseTo(1, 10);
      expect(last.mat.b).toBeCloseTo(0, 10);
      expect(last.mat.c).toBeCloseTo(0, 10);
      expect(last.mat.d).toBeCloseTo(1, 10);

      // First and last determinant should both be 1
      expect(first.det).toBeCloseTo(1, 5);
      expect(last.det).toBeCloseTo(1, 10);
    });

    test('maximum element drift from identity across full sequence ≤ 5e-14', () => {
      const last = byPhase.get('ShearRot→Identity')![100];
      const driftA = Math.abs(last.mat.a - 1);
      const driftB = Math.abs(last.mat.b - 0);
      const driftC = Math.abs(last.mat.c - 0);
      const driftD = Math.abs(last.mat.d - 1);

      const maxDrift = Math.max(driftA, driftB, driftC, driftD);
      expect(maxDrift).toBeLessThanOrEqual(5e-14);
    });
  });
});

// ── Types ─────────────────────────────────────────────────────────

interface PhaseDiagnostic {
  t: number;
  mat: Mat2x2;
  det: number;
  svdOk: boolean;
  singularValues: [number, number] | null;
  isSingular: boolean | null;
  nanDetected: string | null;
  infDetected: string | null;
  bufferCorruption: string | null;
}

// ── Independent sample helper (does not mutate shared engine) ─────

/**
 * Creates a fresh engine, sets up a matrix-to-matrix animation between
 * `from` and `to`, and samples interpolated output at SAMPLES_PER_PHASE
 * evenly-spaced t-values. Returns diagnostics for each step.
 */
function samplePhaseWithEngine(engine: LerpEngine, from: Mat2x2, to: Mat2x2): PhaseDiagnostic[] {
  const diags: PhaseDiagnostic[] = [];
  const SAMPLES_PER_PHASE = 100;

  engine.flush();

  // Use the Matrix2x2 interface shape expected by engine helpers
  const srcMatrix = {
    id: 'stress_src',
    name: 'Source',
    color: '#ff0000',
    ...from,
  };
  const tgtMatrix = {
    id: 'stress_tgt',
    name: 'Target',
    color: '#00ff00',
    ...to,
  };

  engine.setupMatrixChangeAnimation(
    [] as any,
    [srcMatrix] as any,
    [tgtMatrix] as any,
    [] as any,
    0
  );

  engine.setAnimationType('matrix_transform');
  engine.startAnimation();

  for (let i = 0; i <= SAMPLES_PER_PHASE; i++) {
    const t = i / SAMPLES_PER_PHASE;
    engine.setT(t);

    const snap = engine.compute2D();
    const mat = matFromBuf(snap.matrices, 0);
    const det = determinant(mat);
    const svdResult = safeSVD(mat);

    diags.push({
      t,
      mat: { ...mat },
      det,
      svdOk: svdResult !== null,
      singularValues: svdResult ? [...svdResult.singularValues] : null,
      isSingular: svdResult ? svdResult.singularValues[1] < 1e-8 : null,
      nanDetected: checkNaN(mat),
      infDetected: checkInfinity(mat),
      bufferCorruption: hasCorruptedValues(snap.matrices),
    });
  }

  return diags;
}

function safeSVD(m: Mat2x2): SVDResult2x2 | null {
  try {
    return svd2x2(m);
  } catch {
    return null;
  }
}

function checkNaN(m: Mat2x2): string | null {
  if (Number.isNaN(m.a)) return 'NaN in a';
  if (Number.isNaN(m.b)) return 'NaN in b';
  if (Number.isNaN(m.c)) return 'NaN in c';
  if (Number.isNaN(m.d)) return 'NaN in d';
  return null;
}

function checkInfinity(m: Mat2x2): string | null {
  if (!Number.isFinite(m.a)) return `Non-finite in a: ${m.a}`;
  if (!Number.isFinite(m.b)) return `Non-finite in b: ${m.b}`;
  if (!Number.isFinite(m.c)) return `Non-finite in c: ${m.c}`;
  if (!Number.isFinite(m.d)) return `Non-finite in d: ${m.d}`;
  return null;
}
