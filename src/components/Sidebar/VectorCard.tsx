import { useRef, useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Vector2D } from '../../types/index';
import { magnitude, angleDeg } from '../../lib/math/vector2d';

interface VectorCardProps {
  vector: Vector2D;
  onDelete: (id: string) => void;
  onUpdate: (id: string, x: number, y: number) => void;
  isHovered: boolean;
}

export function VectorCard({ vector, onDelete, onUpdate, isHovered }: VectorCardProps) {
  const [xDisplay, setXDisplay] = useState(vector.x.toFixed(2));
  const [yDisplay, setYDisplay] = useState(vector.y.toFixed(2));
  const [xInvalid, setXInvalid] = useState(false);
  const [yInvalid, setYInvalid] = useState(false);

  // Keep display in sync when the vector value changes externally (e.g. from dragging)
  useEffect(() => {
    setXDisplay(vector.x.toFixed(2));
  }, [vector.x]);

  useEffect(() => {
    setYDisplay(vector.y.toFixed(2));
  }, [vector.y]);

  // Debounce timers per input
  const xTimer = useRef<number | null>(null);
  const yTimer = useRef<number | null>(null);

  const handleXChange = (value: string) => {
    setXDisplay(value);
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      setXInvalid(true);
      // Clear the previous debounce since we can't call onUpdate with NaN
      if (xTimer.current !== null) clearTimeout(xTimer.current);
      xTimer.current = null;
      return;
    }

    setXInvalid(false);
    if (xTimer.current !== null) clearTimeout(xTimer.current);
    xTimer.current = window.setTimeout(() => {
      onUpdate(vector.id, parsed, vector.y);
      xTimer.current = null;
    }, 150);
  };

  const handleYChange = (value: string) => {
    setYDisplay(value);
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      setYInvalid(true);
      if (yTimer.current !== null) clearTimeout(yTimer.current);
      yTimer.current = null;
      return;
    }

    setYInvalid(false);
    if (yTimer.current !== null) clearTimeout(yTimer.current);
    yTimer.current = window.setTimeout(() => {
      onUpdate(vector.id, vector.x, parsed);
      yTimer.current = null;
    }, 150);
  };

  const mag = magnitude({ x: vector.x, y: vector.y });
  const angle = angleDeg({ x: vector.x, y: vector.y });

  return (
    <div
      className={`rounded-lg p-3 transition-opacity ${isHovered ? 'opacity-100' : 'opacity-80'}`}
      style={{
        backgroundColor: '#252545',
        borderLeft: `3px solid ${vector.color}`,
      }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-2">
        <span
          className="font-bold text-sm"
          style={{ color: vector.color }}
        >
          {vector.name}
        </span>
        <button
          onClick={() => onDelete(vector.id)}
          className="text-gray-500 hover:text-red-400 transition-colors"
          aria-label={`Delete ${vector.name}`}
        >
          <X size={16} />
        </button>
      </div>

      {/* Input fields */}
      <div className="flex gap-2 mb-2">
        {(['x', 'y'] as const).map((axis) => {
          const display = axis === 'x' ? xDisplay : yDisplay;
          const invalid = axis === 'x' ? xInvalid : yInvalid;
          const handleChange = axis === 'x' ? handleXChange : handleYChange;

          return (
            <div key={axis} className="flex-1">
              <label
                className="block text-xs font-mono mb-0.5"
                style={{ color: '#888' }}
              >
                {axis.toUpperCase()}
              </label>
              <input
                type="text"
                value={display}
                onChange={(e) => handleChange(e.target.value)}
                onBlur={() => {
                  if (axis === 'x') setXInvalid(false);
                  else setYInvalid(false);
                }}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1 focus:ring-[#4ecdc4]"
                style={{
                  backgroundColor: '#1a1a2e',
                  color: '#c8c8d8',
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  borderColor: invalid ? '#ef4444' : 'transparent',
                  borderWidth: invalid ? '1px' : 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Info row */}
      <div className="flex justify-between text-xs font-mono" style={{ color: '#888' }}>
        <span>|{vector.name}| = {mag.toFixed(2)}</span>
        <span>&theta; = {angle.toFixed(1)}&deg;</span>
      </div>
    </div>
  );
}
