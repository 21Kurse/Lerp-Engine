import { useState } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import type {
  Vector2D,
  Matrix2x2,
  ComputedResult,
  NumericResult,
  Vector3D,
  Matrix3x3,
  ComputedResult3D,
} from '../../types/index';
import { useTheme } from '../../lib/ThemeContext';

interface OperationsPanelProps {
  vectors: (Vector2D | Vector3D)[];
  matrices: (Matrix2x2 | Matrix3x3)[];
  computedResults: (ComputedResult | ComputedResult3D)[];
  numericResults: NumericResult[];
  onAddOperation: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply: (v1Id: string, scalar: number) => void;
  onClearResult: (id: string) => void;
  onMatrixTransform: (matrixId: string, vectorId: string) => void;
  onPromoteToVector?: (result: ComputedResult | ComputedResult3D) => void;
  is3D?: boolean;
}

export function OperationsPanel({
  vectors,
  matrices,
  computedResults,
  numericResults,
  onAddOperation,
  onScalarMultiply,
  onClearResult,
  onMatrixTransform,
  onPromoteToVector,
  is3D = false,
}: OperationsPanelProps) {
  const { theme } = useTheme();

  const [v1Id, setV1Id] = useState(vectors[0]?.id ?? '');
  const [v2Id, setV2Id] = useState(vectors[1]?.id ?? '');
  const [scalarVectorId, setScalarVectorId] = useState(vectors[0]?.id ?? '');
  const [scalarValue, setScalarValue] = useState('1');

  // Matrix × Vector transform state
  const [transformMatrixId, setTransformMatrixId] = useState(matrices[0]?.id ?? '');
  const [transformVectorId, setTransformVectorId] = useState(vectors[0]?.id ?? '');

  const disabled = vectors.length < 2;

  // Keep selections in sync when vectors change
  if (vectors.length > 0 && !vectors.find((v) => v.id === v1Id)) {
    setV1Id(vectors[0].id);
  }
  if (vectors.length > 1 && !vectors.find((v) => v.id === v2Id)) {
    setV2Id(vectors[1].id);
  }
  if (vectors.length > 0 && !vectors.find((v) => v.id === scalarVectorId)) {
    setScalarVectorId(vectors[0].id);
  }
  if (matrices.length > 0 && !matrices.find((m) => m.id === transformMatrixId)) {
    setTransformMatrixId(matrices[0].id);
  }
  if (vectors.length > 0 && !vectors.find((v) => v.id === transformVectorId)) {
    setTransformVectorId(vectors[0].id);
  }

  const handleOperation = (op: 'add' | 'sub' | 'dot' | 'cross') => {
    if (!disabled && v1Id && v2Id) {
      onAddOperation(op, v1Id, v2Id);
    }
  };

  const handleScalarApply = () => {
    const s = parseFloat(scalarValue);
    if (!isNaN(s) && scalarVectorId) {
      onScalarMultiply(scalarVectorId, s);
    }
  };

  const btnStyle: React.CSSProperties = {
    backgroundColor: theme.controlBg,
    color: theme.textPrimary,
  };

  const selectStyle: React.CSSProperties = {
    backgroundColor: theme.controlBg,
    color: theme.textPrimary,
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: theme.controlBg,
    color: theme.textPrimary,
  };

  return (
    <div className="px-3 py-2">
      {/* Section title */}
      <h3
        className="text-xs font-semibold uppercase tracking-wider mb-3"
        style={{ color: theme.textPrimary, opacity: 0.6 }}
      >
        Operations
      </h3>

      {/* Vector selection dropdowns */}
      <div className="flex gap-2 mb-2">
        <select
          value={v1Id}
          onChange={(e) => setV1Id(e.target.value)}
          disabled={disabled}
          className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
          style={{ ...selectStyle, opacity: disabled ? 0.4 : 1 }}
        >
          {vectors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <span className="flex items-center text-xs" style={{ color: theme.textSecondary }}>
          &nbsp;with&nbsp;
        </span>

        <select
          value={v2Id}
          onChange={(e) => setV2Id(e.target.value)}
          disabled={disabled}
          className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
          style={{ ...selectStyle, opacity: disabled ? 0.4 : 1 }}
        >
          {vectors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {/* Operation buttons */}
      <div className="flex gap-1.5 mb-3">
        {[
          { label: '+', op: 'add' as const, color: '#d93600ff' },
          { label: '−', op: 'sub' as const, color: '#3cb3d3ff' },
          { label: '•', op: 'dot' as const, color: '#00a63dff' },
          { label: '×', op: 'cross' as const, color: '#a78bfa' },
        ].map(({ label, op, color }) => (
          <button
            key={op}
            onClick={() => handleOperation(op)}
            disabled={disabled}
            className="flex-1 py-1 rounded text-sm font-bold transition-opacity hover:opacity-80 disabled:opacity-30"
            style={{ ...btnStyle, color }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Matrix × Vector transform */}
      {matrices.length > 0 && vectors.length > 0 && (
        <div className="mb-3">
          <div className="flex gap-2 items-center mb-1.5">
            <span style={{ color: theme.textSecondary }} className="text-xs whitespace-nowrap">
              Transform
            </span>
          </div>
          <div className="flex gap-2 items-center">
            <select
              value={transformMatrixId}
              onChange={(e) => setTransformMatrixId(e.target.value)}
              className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
              style={{ ...selectStyle }}
            >
              {matrices.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <span style={{ color: theme.textSecondary }} className="text-xs">
              ·
            </span>

            <select
              value={transformVectorId}
              onChange={(e) => setTransformVectorId(e.target.value)}
              className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
              style={{ ...selectStyle }}
            >
              {vectors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => onMatrixTransform(transformMatrixId, transformVectorId)}
              className="px-2 py-1 rounded text-xs transition-opacity hover:opacity-80"
              style={{ ...btnStyle, color: '#a78bfa' }}
            >
              M·v
            </button>
          </div>
        </div>
      )}

      {/* Scalar multiply */}
      <div className="mb-3">
        <div className="flex gap-2 items-center">
          <select
            value={scalarVectorId}
            onChange={(e) => setScalarVectorId(e.target.value)}
            disabled={vectors.length === 0}
            className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
            style={{ ...selectStyle, opacity: vectors.length === 0 ? 0.4 : 1 }}
          >
            {vectors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <span style={{ color: theme.textSecondary }} className="text-xs">
            &times;
          </span>

          <input
            type="number"
            value={scalarValue}
            onChange={(e) => setScalarValue(e.target.value)}
            className="w-16 px-2 py-1 rounded text-right text-xs outline-none font-mono"
            style={{ ...inputStyle }}
          />

          <button
            onClick={handleScalarApply}
            disabled={vectors.length === 0}
            className="px-2 py-1 rounded text-xs transition-opacity hover:opacity-80 disabled:opacity-30"
            style={{ ...btnStyle, color: '#22d3ee' }}
          >
            Apply
          </button>
        </div>
      </div>

      {/* Divider */}
      <hr style={{ borderColor: theme.sidebarBorder }} className="mb-3" />

      {/* Computed result vectors */}
      {computedResults.length > 0 && (
        <div className="mb-3">
          <h4
            className="text-xs font-semibold mb-1.5"
            style={{ color: theme.textPrimary, opacity: 0.6 }}
          >
            Result Vectors
          </h4>
          <div className="flex flex-col gap-1">
            {computedResults.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between px-2 py-1 rounded text-xs"
                style={{ backgroundColor: theme.resultBg }}
              >
                <span
                  className="font-mono truncate mr-2 flex items-center gap-1.5"
                  style={{ color: theme.textPrimary }}
                >
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: r.color, opacity: 0.8 }}
                  />
                  {is3D
                    ? `${r.label} = (${r.vector.x.toFixed(1)}, ${r.vector.y.toFixed(1)}, ${(r as ComputedResult3D).vector.z?.toFixed(1) ?? '0.0'})`
                    : `${r.label} = (${r.vector.x.toFixed(1)}, ${r.vector.y.toFixed(1)})`}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {onPromoteToVector && (
                    <button
                      onClick={() => onPromoteToVector(r)}
                      className="p-0.5 rounded transition-colors hover:bg-white/10"
                      aria-label={`Promote ${r.label} to vector`}
                      title="Add as vector"
                    >
                      <ArrowUpRight
                        size={12}
                        style={{ color: theme.accentHighlight ?? '#4ecdc4' }}
                      />
                    </button>
                  )}
                  <button onClick={() => onClearResult(r.id)} aria-label={`Clear ${r.label}`}>
                    <X size={12} style={{ color: theme.textMuted }} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Numeric results */}
      {numericResults.length > 0 && (
        <div className="mb-1">
          <h4
            className="text-xs font-semibold mb-1.5"
            style={{ color: theme.textPrimary, opacity: 0.6 }}
          >
            Numeric Results
          </h4>
          <div className="flex flex-col gap-1">
            {numericResults.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between px-2 py-1 rounded text-xs"
                style={{ backgroundColor: theme.resultBg }}
              >
                <span className="font-mono truncate mr-2" style={{ color: theme.textPrimary }}>
                  {r.label} = {r.value.toFixed(2)}
                </span>
                <button onClick={() => onClearResult(r.id)} aria-label={`Clear ${r.label}`}>
                  <X size={12} style={{ color: theme.textMuted }} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {computedResults.length === 0 && numericResults.length === 0 && (
        <p className="text-xs italic" style={{ color: theme.textSecondary, opacity: 0.5 }}>
          No results yet
        </p>
      )}
    </div>
  );
}
