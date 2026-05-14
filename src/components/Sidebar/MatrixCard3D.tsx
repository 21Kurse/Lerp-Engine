import { useRef, useState, useEffect } from 'react';
import { Check, X, Plus } from 'lucide-react';
import type { Matrix3x3 } from '../../types/index';
import {
  determinant,
  eigenDecomposition,
  basisVectors as getBasisVectors,
} from '../../lib/math/matrix3x3';
import { useTheme } from '../../lib/ThemeContext';

interface MatrixCard3DProps {
  matrix: Matrix3x3;
  onDelete: (id: string) => void;
  onUpdate: (
    id: string,
    m00: number,
    m01: number,
    m02: number,
    m10: number,
    m11: number,
    m12: number,
    m20: number,
    m21: number,
    m22: number
  ) => void;
  isActive: boolean;
  onToggleActive: (id: string) => void;
  onAddVectorWithCoords3D?: (x: number, y: number, z: number) => void;
}

const cells = ['m00', 'm01', 'm02', 'm10', 'm11', 'm12', 'm20', 'm21', 'm22'] as const;

export function MatrixCard3D({
  matrix,
  onDelete,
  onUpdate,
  isActive,
  onToggleActive,
  onAddVectorWithCoords3D,
}: MatrixCard3DProps) {
  const { theme } = useTheme();
  const [displays, setDisplays] = useState<Record<string, string>>(() => {
    const d: Record<string, string> = {};
    for (const k of cells) d[k] = (matrix as any)[k].toFixed(2);
    return d;
  });

  const [invalids, setInvalids] = useState<Record<string, boolean>>(() => {
    const i: Record<string, boolean> = {};
    for (const k of cells) i[k] = false;
    return i;
  });

  // Keep display values in sync when matrix changes externally
  useEffect(() => {
    setDisplays((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const k of cells) {
        const v = (matrix as any)[k].toFixed(2);
        if (next[k] !== v) {
          next[k] = v;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [matrix]);

  // Debounce timers per cell
  const timersRef = useRef<Record<string, number | null>>({
    m00: null,
    m01: null,
    m02: null,
    m10: null,
    m11: null,
    m12: null,
    m20: null,
    m21: null,
    m22: null,
  });

  const debouncedUpdate = (key: (typeof cells)[number], value: string) => {
    setDisplays((prev) => ({ ...prev, [key]: value }));
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      setInvalids((prev) => ({ ...prev, [key]: true }));
      if (timersRef.current[key] !== null) clearTimeout(timersRef.current[key]!);
      timersRef.current[key] = null;
      return;
    }

    setInvalids((prev) => ({ ...prev, [key]: false }));
    if (timersRef.current[key] !== null) clearTimeout(timersRef.current[key]!);
    timersRef.current[key] = window.setTimeout(() => {
      const m = {
        m00: matrix.m00,
        m01: matrix.m01,
        m02: matrix.m02,
        m10: matrix.m10,
        m11: matrix.m11,
        m12: matrix.m12,
        m20: matrix.m20,
        m21: matrix.m21,
        m22: matrix.m22,
      };
      (m as any)[key] = parsed;
      onUpdate(matrix.id, m.m00, m.m01, m.m02, m.m10, m.m11, m.m12, m.m20, m.m21, m.m22);
      timersRef.current[key] = null;
    }, 150);
  };

  const det = determinant(matrix);
  const isSingular = Math.abs(det) < 1e-10;
  const eigen = eigenDecomposition(matrix);
  const bv = getBasisVectors(matrix);

  // Complex eigenvalue text segment
  let complexEigenText = '';
  if (eigen.complex.length > 0) {
    const ce = eigen.complex[0];
    const realPart = ce.valueReal.toFixed(2);
    const imagPart = ce.valueImag.toFixed(2);
    complexEigenText = `λ = ${realPart} ± ${imagPart}i`;
  }

  return (
    <div
      className={`rounded-xl p-3 transition-all duration-300 z-10 relative shadow-sm hover:shadow-md hover:scale-[1.01]`}
      style={{
        backgroundColor: isActive ? matrix.color + '22' : theme.cardBg + 'e6',
        borderLeft: `4px solid ${matrix.color}`,
        borderTop: `1px solid ${theme.sidebarBorder}`,
        borderRight: `1px solid ${theme.sidebarBorder}`,
        borderBottom: `1px solid ${theme.sidebarBorder}`,
        boxShadow: isActive ? `0 0 16px ${matrix.color}40` : 'none',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="font-bold text-sm" style={{ color: matrix.color }}>
          {matrix.name}
        </span>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleActive(matrix.id)}
            className="w-4 h-4 border rounded flex items-center justify-center"
            style={{
              borderColor: isActive ? matrix.color : '#555',
              backgroundColor: isActive ? matrix.color + '33' : 'transparent',
            }}
            aria-label={`Toggle active for ${matrix.name}`}
          >
            {isActive && <Check size={10} color={matrix.color} />}
          </button>

          <button
            onClick={() => onDelete(matrix.id)}
            className="text-gray-500 hover:text-red-400 transition-colors"
            aria-label={`Delete ${matrix.name}`}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Matrix inputs — 3×3 grid */}
      <div className="grid grid-cols-3 gap-1 mb-3 w-fit" style={{ fontFamily: 'monospace' }}>
        {cells.map((key) => (
          <input
            key={key}
            type="text"
            value={displays[key]}
            onChange={(e) => debouncedUpdate(key, e.target.value)}
            onBlur={() => setInvalids((prev) => ({ ...prev, [key]: false }))}
            className="w-14 px-1.5 py-1 rounded text-right outline-none focus:ring-1 focus:ring-[#4ecdc4]"
            style={{
              backgroundColor: theme.inputBg,
              color: theme.inputText,
              fontSize: '0.75rem',
              borderColor: invalids[key] ? '#ef4444' : 'transparent',
              borderWidth: invalids[key] ? '1px' : 0,
            }}
          />
        ))}
      </div>

      {/* Computed info */}
      <div className="text-xs" style={{ fontFamily: 'monospace', color: theme.textSecondary }}>
        <div className="mb-1">
          det = {det.toFixed(2)}
          {isSingular && <span style={{ color: '#f59e0b' }}>(singular)</span>}
        </div>

        {/* Eigenvalues / Eigenvectors */}
        <div className="mb-1 flex flex-col gap-0.5">
          {eigen.real.map((pair, i) => (
            <div key={i} className="flex items-center justify-between group/eigen">
              <span className="truncate mr-2">
                λ{eigen.real.length > 1 ? i + 1 : ''}={pair.value.toFixed(2)}: v=(
                {pair.vector.x.toFixed(2)}, {pair.vector.y.toFixed(2)}, {pair.vector.z.toFixed(2)})
              </span>
              <button
                onClick={() =>
                  onAddVectorWithCoords3D?.(pair.vector.x, pair.vector.y, pair.vector.z)
                }
                className="opacity-0 group-hover/eigen:opacity-100 p-0.5 rounded hover:bg-gray-500/20 transition-all text-gray-400 hover:text-white flex-shrink-0"
                title="Add eigenvector to space"
              >
                <Plus size={12} />
              </button>
            </div>
          ))}
          {complexEigenText && <div>{complexEigenText}</div>}
        </div>

        {/* Basis vectors */}
        <div className="flex flex-col gap-0.5">
          <span>
            e1' = ({bv.e1.x.toFixed(2)}, {bv.e1.y.toFixed(2)}, {bv.e1.z.toFixed(2)})
          </span>
          <span>
            e2' = ({bv.e2.x.toFixed(2)}, {bv.e2.y.toFixed(2)}, {bv.e2.z.toFixed(2)})
          </span>
          <span>
            e3' = ({bv.e3.x.toFixed(2)}, {bv.e3.y.toFixed(2)}, {bv.e3.z.toFixed(2)})
          </span>
        </div>
      </div>
    </div>
  );
}
