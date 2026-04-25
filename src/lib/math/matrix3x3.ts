// ── Pure 3x3 matrix math utilities ──────────────────────────
import type { Matrix3x3, EigenResult3D, ComplexEigenPair } from '../../types/index';

type Vec3 = { x: number; y: number; z: number };

// ── Basic operations ────────────────────────────────────────

export function determinant(m: Matrix3x3): number {
  return (
    m.m00 * (m.m11 * m.m22 - m.m12 * m.m21) -
    m.m01 * (m.m10 * m.m22 - m.m12 * m.m20) +
    m.m02 * (m.m10 * m.m21 - m.m11 * m.m20)
  );
}

export function identityMatrix(): Matrix3x3 {
  return {
    id: '__identity__',
    name: 'I',
    m00: 1, m01: 0, m02: 0,
    m10: 0, m11: 1, m12: 0,
    m20: 0, m21: 0, m22: 1,
    color: '#888',
  };
}

export function transformPoint(m: Matrix3x3, p: Vec3): Vec3 {
  return {
    x: m.m00 * p.x + m.m01 * p.y + m.m02 * p.z,
    y: m.m10 * p.x + m.m11 * p.y + m.m12 * p.z,
    z: m.m20 * p.x + m.m21 * p.y + m.m22 * p.z,
  };
}

export function basisVectors(m: Matrix3x3): { e1: Vec3; e2: Vec3; e3: Vec3 } {
  return {
    e1: { x: m.m00, y: m.m10, z: m.m20 },
    e2: { x: m.m01, y: m.m11, z: m.m21 },
    e3: { x: m.m02, y: m.m12, z: m.m22 },
  };
}

export function multiply(a: Matrix3x3, b: Matrix3x3): Matrix3x3 {
  return {
    id: '__composite__',
    name: 'A*B',
    m00: a.m00 * b.m00 + a.m01 * b.m10 + a.m02 * b.m20,
    m01: a.m00 * b.m01 + a.m01 * b.m11 + a.m02 * b.m21,
    m02: a.m00 * b.m02 + a.m01 * b.m12 + a.m02 * b.m22,
    m10: a.m10 * b.m00 + a.m11 * b.m10 + a.m12 * b.m20,
    m11: a.m10 * b.m01 + a.m11 * b.m11 + a.m12 * b.m21,
    m12: a.m10 * b.m02 + a.m11 * b.m12 + a.m12 * b.m22,
    m20: a.m20 * b.m00 + a.m21 * b.m10 + a.m22 * b.m20,
    m21: a.m20 * b.m01 + a.m21 * b.m11 + a.m22 * b.m21,
    m22: a.m20 * b.m02 + a.m21 * b.m12 + a.m22 * b.m22,
    color: '#fff',
  };
}

// ── Eigen decomposition via Jacobi method ───────────────────
// Iterative Givens rotations on the symmetric part of the matrix.
// Converges in <=50 iterations for 3x3 with epsilon=1e-10.

function toArray(m: Matrix3x3): number[][] {
  return [
    [m.m00, m.m01, m.m02],
    [m.m10, m.m11, m.m12],
    [m.m20, m.m21, m.m22],
  ];
}

function symmetrize(a: number[][]): number[][] {
  const n = a.length;
  const s: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      s[i][j] = (a[i][j] + a[j][i]) / 2;
    }
  }
  return s;
}

function offDiagonalNorm(a: number[][]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < a.length; j++) {
      if (i !== j) sum += a[i][j] * a[i][j];
    }
  }
  return Math.sqrt(sum);
}

function jacobiEigensolve(a: number[][]): { values: number[]; vectors: number[][] } {
  const n = a.length;
  // Working copy
  const T: number[][] = a.map(row => [...row]);
  // Accumulator for eigenvectors (identity start)
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  const epsilon = 1e-10;
  const maxIter = 50;

  for (let iter = 0; iter < maxIter; iter++) {
    // Find largest off-diagonal element
    let maxVal = 0;
    let p = 0, q = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(T[i][j]) > maxVal) {
          maxVal = Math.abs(T[i][j]);
          p = i;
          q = j;
        }
      }
    }

    if (maxVal < epsilon) break;

    // Compute Givens rotation
    const diff = T[q][q] - T[p][p];
    const theta = 0.5 * Math.atan2(2 * T[p][q], diff || 1e-30);
    const c = Math.cos(theta);
    const s = Math.sin(theta);

    // Apply rotation to T
    const T_new: number[][] = T.map(row => [...row]);
    for (let i = 0; i < n; i++) {
      if (i !== p && i !== q) {
        const ti = T[i][p];
        const tj = T[i][q];
        T_new[i][p] = T_new[p][i] = c * ti + s * tj;
        T_new[i][q] = T_new[q][i] = -s * ti + c * tj;
      }
    }
    T_new[p][p] = c * c * T[p][p] + 2 * s * c * T[p][q] + s * s * T[q][q];
    T_new[q][q] = s * s * T[p][p] - 2 * s * c * T[p][q] + c * c * T[q][q];
    T_new[p][q] = T_new[q][p] = 0;

    // Apply rotation to eigenvector accumulator
    const V_new: number[][] = V.map(row => [...row]);
    for (let i = 0; i < n; i++) {
      V_new[i][p] = c * V[i][p] + s * V[i][q];
      V_new[i][q] = -s * V[i][p] + c * V[i][q];
    }

    Object.assign(T, T_new.map(row => row));
    // Must use saved values — reassign V after computing all columns
    for (let i = 0; i < n; i++) {
      V[i][p] = V_new[i][p];
      V[i][q] = V_new[i][q];
    }
  }

  const values: number[] = [];
  for (let i = 0; i < n; i++) values.push(T[i][i]);

  return { values, vectors: V };
}

// ── Characteristic polynomial solver for non-symmetric matrices
// Falls back to cubic formula when Jacobi residual is high.

function solveCubic(a: number, b: number, c: number, d: number): number[] {
  // Solve ax^3 + bx^2 + cx + d = 0, return real roots
  if (Math.abs(a) < 1e-15) {
    // Degenerate to quadratic
    if (Math.abs(b) < 1e-15) return [-d / c];
    const disc = c * c - 4 * b * d;
    if (disc < 0) return [];
    return [(-c + Math.sqrt(disc)) / (2 * b), (-c - Math.sqrt(disc)) / (2 * b)];
  }

  // Depressed cubic substitution: x = t - b/(3a)
  const p = (3 * a * c - b * b) / (3 * a * a);
  const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
  const disc = (q * q / 4) + (p * p * p / 27);

  const shift = b / (3 * a);
  const roots: number[] = [];

  if (disc > 1e-15) {
    // One real root
    const sqrtD = Math.sqrt(disc);
    const u = -q / 2 + sqrtD;
    const v = -q / 2 - sqrtD;
    const cbrtU = Math.sign(u) * Math.pow(Math.abs(u), 1 / 3);
    const cbrtV = Math.sign(v) * Math.pow(Math.abs(v), 1 / 3);
    roots.push(cbrtU + cbrtV - shift);
  } else if (disc < -1e-15) {
    // Three real roots (trigonometric method)
    const m = 2 * Math.sqrt(-p / 3);
    const theta = Math.acos((3 * q) / (2 * p) * Math.sqrt(-3 / p)) / 3;
    roots.push(2 * m * Math.cos(theta) - shift);
    roots.push(2 * m * Math.cos(theta - 2 * Math.PI / 3) - shift);
    roots.push(2 * m * Math.cos(theta - 4 * Math.PI / 3) - shift);
  } else {
    // Multiple root
    if (Math.abs(p) < 1e-15 && Math.abs(q) < 1e-15) {
      roots.push(-shift);
    } else {
      const cbrtQ2 = Math.sign(q / 2) * Math.pow(Math.abs(q / 2), 1 / 3);
      roots.push(2 * cbrtQ2 - shift);
      roots.push(-cbrtQ2 - shift);
    }
  }

  return roots;
}

export function eigenDecomposition(m: Matrix3x3): EigenResult3D {
  const result: EigenResult3D = { real: [], complex: [] };

  // Step 1: Try Jacobi on symmetric part
  const sym = symmetrize(toArray(m));
  const jacobiResidual = offDiagonalNorm(sym);

  // Compute characteristic polynomial coefficients
  // det(A - lambda*I) = -lambda^3 + tr(A)*lambda^2 - C*lambda + det(A) = 0
  const tr = m.m00 + m.m11 + m.m22;
  const C = (m.m00 * m.m11 - m.m01 * m.m10) +
            (m.m00 * m.m22 - m.m02 * m.m20) +
            (m.m11 * m.m22 - m.m12 * m.m21);
  const det = determinant(m);

  // Solve: lambda^3 - tr*lambda^2 + C*lambda - det = 0
  const eigenvalues = solveCubic(1, -tr, C, -det);

  if (eigenvalues.length === 3) {
    // All real — compute eigenvectors by solving (A - lambda*I)v = 0 via SVD-like approach
    for (const lambda of eigenvalues) {
      const mat: number[][] = [
        [m.m00 - lambda, m.m01, m.m02],
        [m.m10, m.m11 - lambda, m.m12],
        [m.m20, m.m21, m.m22 - lambda],
      ];

      // Find null space vector: take cross product of two rows
      let v: Vec3 | null = null;

      // Try pairs of rows to find a non-zero cross product
      const rows = mat.map(r => ({ x: r[0], y: r[1], z: r[2] }));
      for (let i = 0; i < 3 && !v; i++) {
        for (let j = i + 1; j < 3 && !v; j++) {
          const cx = rows[i].y * rows[j].z - rows[i].z * rows[j].y;
          const cy = rows[i].z * rows[j].x - rows[i].x * rows[j].z;
          const cz = rows[i].x * rows[j].y - rows[i].y * rows[j].x;
          const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
          if (len > 1e-10) {
            v = { x: cx / len, y: cy / len, z: cz / len };
          }
        }
      }

      if (!v) {
        // Matrix is essentially lambda*I — any vector works
        v = { x: 1, y: 0, z: 0 };
      }

      result.real.push({ value: lambda, vector: v });
    }
  } else if (eigenvalues.length === 1) {
    // One real + two complex conjugate eigenvalues
    const lambda = eigenvalues[0];
    const mat: number[][] = [
      [m.m00 - lambda, m.m01, m.m02],
      [m.m10, m.m11 - lambda, m.m12],
      [m.m20, m.m21, m.m22 - lambda],
    ];

    let v: Vec3 = { x: 1, y: 0, z: 0 };
    const rows = mat.map(r => ({ x: r[0], y: r[1], z: r[2] }));
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        const cx = rows[i].y * rows[j].z - rows[i].z * rows[j].y;
        const cy = rows[i].z * rows[j].x - rows[i].x * rows[j].z;
        const cz = rows[i].x * rows[j].y - rows[i].y * rows[j].x;
        const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
        if (len > 1e-10) {
          v = { x: cx / len, y: cy / len, z: cz / len };
          break;
        }
      }
    }

    result.real.push({ value: lambda, vector: v });

    // Complex pair: the two remaining eigenvalues are roots of a quadratic
    // From (lambda - real_root)(lambda^2 + BL*lambda + CL) = 0
    const B = C / lambda - tr; // derived from coefficient matching
    const CL = -det / lambda;
    const quadDisc = B * B - 4 * CL;

    if (quadDisc < 0) {
      result.complex.push({
        valueReal: -B / 2,
        valueImag: Math.sqrt(-quadDisc) / 2,
      });
    }
  }

  // Sort real eigenvalues by magnitude descending
  result.real.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));

  return result;
}
