import React, { useRef, useState, useEffect } from 'react';
import { Check, X, Plus, ChevronDown, ChevronRight } from 'lucide-react';
import type { Matrix2x2 } from '../../types/index';
import { determinant, eigenDecomposition } from '../../lib/math/matrix2x2';
import { useTheme } from '../../lib/ThemeContext';

interface MatrixCardProps {
  matrix: Matrix2x2;
  onDelete: (id: string) => void;
  onUpdate: (id: string, a: number, b: number, c: number, d: number) => void;
  isActive: boolean;
  onToggleActive: (id: string) => void;
  onAddVectorWithCoords?: (x: number, y: number) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const inputs = ['a', 'b', 'c', 'd'] as const;

export const MatrixCard = React.memo(function MatrixCard({
  matrix,
  onDelete,
  onUpdate,
  isActive,
  onToggleActive,
  onAddVectorWithCoords,
  isExpanded,
  onToggleExpand,
}: MatrixCardProps) {
  const { theme } = useTheme();
  const [displayA, setDisplayA] = useState(matrix.a.toFixed(2));
  const [displayB, setDisplayB] = useState(matrix.b.toFixed(2));
  const [displayC, setDisplayC] = useState(matrix.c.toFixed(2));
  const [displayD, setDisplayD] = useState(matrix.d.toFixed(2));

  const [invalidA, setInvalidA] = useState(false);
  const [invalidB, setInvalidB] = useState(false);
  const [invalidC, setInvalidC] = useState(false);
  const [invalidD, setInvalidD] = useState(false);

  // Keep display values in sync when matrix changes externally
  useEffect(() => {
    setDisplayA(matrix.a.toFixed(2));
  }, [matrix.a]);
  useEffect(() => {
    setDisplayB(matrix.b.toFixed(2));
  }, [matrix.b]);
  useEffect(() => {
    setDisplayC(matrix.c.toFixed(2));
  }, [matrix.c]);
  useEffect(() => {
    setDisplayD(matrix.d.toFixed(2));
  }, [matrix.d]);

  // Debounce timers per input
  const timerA = useRef<number>(0);
  const timerB = useRef<number>(0);
  const timerC = useRef<number>(0);
  const timerD = useRef<number>(0);

  const debouncedUpdate = (
    key: (typeof inputs)[number],
    value: string,
    setDisplay: (v: string) => void,
    setInvalid: (v: boolean) => void,
    timerRef: React.MutableRefObject<number>
  ) => {
    setDisplay(value);
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      setInvalid(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    setInvalid(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const mat = { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d };
      switch (key) {
        case 'a':
          mat.a = parsed;
          break;
        case 'b':
          mat.b = parsed;
          break;
        case 'c':
          mat.c = parsed;
          break;
        case 'd':
          mat.d = parsed;
          break;
      }
      onUpdate(matrix.id, mat.a, mat.b, mat.c, mat.d);
      timerRef.current = 0;
    }, 150);
  };

  const det = determinant(matrix);
  const isSingular = Math.abs(det) < 1e-10;
  const eigen = eigenDecomposition(matrix);

  const inputStates = {
    a: {
      display: displayA,
      invalid: invalidA,
      setDisplay: setDisplayA,
      setInvalid: setInvalidA,
      timerRef: timerA,
    },
    b: {
      display: displayB,
      invalid: invalidB,
      setDisplay: setDisplayB,
      setInvalid: setInvalidB,
      timerRef: timerB,
    },
    c: {
      display: displayC,
      invalid: invalidC,
      setDisplay: setDisplayC,
      setInvalid: setInvalidC,
      timerRef: timerC,
    },
    d: {
      display: displayD,
      invalid: invalidD,
      setDisplay: setDisplayD,
      setInvalid: setInvalidD,
      timerRef: timerD,
    },
  };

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
      <div
        className="flex items-center justify-between mb-2 cursor-pointer select-none"
        onClick={onToggleExpand}
      >
        <div className="flex items-center gap-1.5">
          <button
            className="transition-colors"
            style={{ color: theme.textMuted }}
            onMouseEnter={(e) => (e.currentTarget.style.color = theme.textPrimary)}
            onMouseLeave={(e) => (e.currentTarget.style.color = theme.textMuted)}
          >
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          <span className="font-bold text-sm" style={{ color: matrix.color }}>
            {matrix.name}
          </span>
        </div>

        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {/* Active toggle */}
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

          {/* Delete */}
          <button
            onClick={() => onDelete(matrix.id)}
            className="text-gray-500 hover:text-red-400 transition-colors"
            aria-label={`Delete ${matrix.name}`}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* Matrix inputs — 2×2 grid */}
          <div className="grid grid-cols-2 gap-1.5 mb-3 w-fit" style={{ fontFamily: 'monospace' }}>
            {inputs.map((key) => {
              const state = inputStates[key];
              return (
                <input
                  key={key}
                  type="text"
                  value={state.display}
                  onChange={(e) =>
                    debouncedUpdate(
                      key,
                      e.target.value,
                      state.setDisplay,
                      state.setInvalid,
                      state.timerRef
                    )
                  }
                  onBlur={() => state.setInvalid(false)}
                  className="w-16 px-2 py-1 rounded text-right outline-none focus:ring-1 focus:ring-[#4ecdc4]"
                  style={{
                    backgroundColor: theme.inputBg,
                    color: theme.inputText,
                    fontSize: '0.8rem',
                    borderColor: state.invalid ? '#ef4444' : 'transparent',
                    borderWidth: state.invalid ? '1px' : 0,
                  }}
                />
              );
            })}
          </div>

          {/* Computed info */}
          <div className="text-xs" style={{ fontFamily: 'monospace', color: theme.textSecondary }}>
            {/* Determinant */}
            <div className="mb-1">
              det = {det.toFixed(2)}
              {isSingular && (
                <span className="ml-1" style={{ color: '#f59e0b' }}>
                  (singular)
                </span>
              )}
            </div>

            {/* Eigenvalues / Eigenvectors */}
            <div className="mb-1 flex flex-col gap-0.5">
              {eigen.real.map((pair, i) => (
                <div key={i} className="flex items-center justify-between group/eigen">
                  <span>
                    λ{eigen.real.length > 1 ? i + 1 : ''}={pair.value.toFixed(2)}: v=(
                    {pair.vector.x.toFixed(2)}, {pair.vector.y.toFixed(2)})
                  </span>
                  <button
                    onClick={() => onAddVectorWithCoords?.(pair.vector.x, pair.vector.y)}
                    className="opacity-0 group-hover/eigen:opacity-100 p-0.5 rounded hover:bg-gray-500/20 transition-all text-gray-400 hover:text-white"
                    title="Add eigenvector to space"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              ))}
              {complexEigenText && <div>{complexEigenText}</div>}
            </div>

            {/* Basis vectors */}
            <div className="flex gap-3">
              <span>
                î = ({matrix.a.toFixed(2)}, {matrix.c.toFixed(2)})
              </span>
              <span>
                ĵ = ({matrix.b.toFixed(2)}, {matrix.d.toFixed(2)})
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
});
