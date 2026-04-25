import { useState } from 'react';
import { X } from 'lucide-react';
import type { Vector2D, ComputedResult, NumericResult, Vector3D, ComputedResult3D } from '../../types/index';

interface OperationsPanelProps {
  vectors: (Vector2D | Vector3D)[];
  computedResults: (ComputedResult | ComputedResult3D)[];
  numericResults: NumericResult[];
  onAddOperation: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply: (v1Id: string, scalar: number) => void;
  onClearResult: (id: string) => void;
  is3D?: boolean;
}

const BTN_STYLE: React.CSSProperties = {
  backgroundColor: '#2a2a4a',
  color: '#c8c8d8',
};

const SELECT_STYLE: React.CSSProperties = {
  backgroundColor: '#2a2a4a',
  color: '#c8c8d8',
};

const INPUT_STYLE: React.CSSProperties = {
  backgroundColor: '#2a2a4a',
  color: '#c8c8d8',
};

export function OperationsPanel({
  vectors,
  computedResults,
  numericResults,
  onAddOperation,
  onScalarMultiply,
  onClearResult,
  is3D = false,
}: OperationsPanelProps) {
  const [v1Id, setV1Id] = useState(vectors[0]?.id ?? '');
  const [v2Id, setV2Id] = useState(vectors[1]?.id ?? '');
  const [scalarVectorId, setScalarVectorId] = useState(vectors[0]?.id ?? '');
  const [scalarValue, setScalarValue] = useState('1');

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

  return (
    <div className="px-3 py-2">
      {/* Section title */}
      <h3
        className="text-xs font-semibold uppercase tracking-wider mb-3"
        style={{ color: '#c8c8d8', opacity: 0.6 }}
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
          style={{ ...SELECT_STYLE, opacity: disabled ? 0.4 : 1 }}
        >
          {vectors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <span
          className="flex items-center text-xs"
          style={{ color: '#888' }}
        >
          &nbsp;with&nbsp;
        </span>

        <select
          value={v2Id}
          onChange={(e) => setV2Id(e.target.value)}
          disabled={disabled}
          className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
          style={{ ...SELECT_STYLE, opacity: disabled ? 0.4 : 1 }}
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
          { label: '+', op: 'add' as const, color: '#4ecdc4' },
          { label: '−', op: 'sub' as const, color: '#ff6b6b' },
          { label: '·', op: 'dot' as const, color: '#ffd93d' },
          { label: '×', op: 'cross' as const, color: '#a78bfa' },
        ].map(({ label, op, color }) => (
          <button
            key={op}
            onClick={() => handleOperation(op)}
            disabled={disabled}
            className="flex-1 py-1 rounded text-sm font-bold transition-opacity hover:opacity-80 disabled:opacity-30"
            style={{ ...BTN_STYLE, color }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scalar multiply */}
      <div className="mb-3">
        <div className="flex gap-2 items-center">
          <select
            value={scalarVectorId}
            onChange={(e) => setScalarVectorId(e.target.value)}
            disabled={vectors.length === 0}
            className="flex-1 px-2 py-1 rounded text-xs outline-none cursor-pointer"
            style={{ ...SELECT_STYLE, opacity: vectors.length === 0 ? 0.4 : 1 }}
          >
            {vectors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <span style={{ color: '#888' }} className="text-xs">
            &times;
          </span>

          <input
            type="number"
            value={scalarValue}
            onChange={(e) => setScalarValue(e.target.value)}
            className="w-16 px-2 py-1 rounded text-right text-xs outline-none font-mono"
            style={{ ...INPUT_STYLE }}
          />

          <button
            onClick={handleScalarApply}
            disabled={vectors.length === 0}
            className="px-2 py-1 rounded text-xs transition-opacity hover:opacity-80 disabled:opacity-30"
            style={{ ...BTN_STYLE, color: '#22d3ee' }}
          >
            Apply
          </button>
        </div>
      </div>

      {/* Divider */}
      <hr style={{ borderColor: '#333' }} className="mb-3" />

      {/* Computed result vectors */}
      {computedResults.length > 0 && (
        <div className="mb-3">
          <h4
            className="text-xs font-semibold mb-1.5"
            style={{ color: '#c8c8d8', opacity: 0.6 }}
          >
            Result Vectors
          </h4>
          <div className="flex flex-col gap-1">
            {computedResults.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between px-2 py-1 rounded text-xs"
                style={{ backgroundColor: '#252545' }}
              >
                <span className="font-mono truncate mr-2">
                  {is3D
                    ? `${r.label} = (${r.vector.x.toFixed(1)}, ${r.vector.y.toFixed(1)}, ${(r as ComputedResult3D).vector.z?.toFixed(1) ?? '0.0'})`
                    : `${r.label} = (${r.vector.x.toFixed(1)}, ${r.vector.y.toFixed(1)})`}
                </span>
                <button
                  onClick={() => onClearResult(r.id)}
                  aria-label={`Clear ${r.label}`}
                >
                  <X size={12} style={{ color: '#666' }} />
                </button>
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
            style={{ color: '#c8c8d8', opacity: 0.6 }}
          >
            Numeric Results
          </h4>
          <div className="flex flex-col gap-1">
            {numericResults.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between px-2 py-1 rounded text-xs"
                style={{ backgroundColor: '#252545' }}
              >
                <span className="font-mono truncate mr-2">
                  {r.label} = {r.value.toFixed(2)}
                </span>
                <button
                  onClick={() => onClearResult(r.id)}
                  aria-label={`Clear ${r.label}`}
                >
                  <X size={12} style={{ color: '#666' }} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {computedResults.length === 0 && numericResults.length === 0 && (
        <p className="text-xs italic" style={{ color: '#888', opacity: 0.5 }}>
          No results yet
        </p>
      )}
    </div>
  );
}
