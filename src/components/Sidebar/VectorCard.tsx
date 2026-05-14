import { useRef, useState, useEffect } from 'react';
import { X, Lock, Unlock } from 'lucide-react';
import type { Vector2D, VectorLockProperty } from '../../types/index';
import { magnitude, angleDeg } from '../../lib/math/vector2d';
import { useTheme } from '../../lib/ThemeContext';

interface VectorCardProps {
  vector: Vector2D;
  onDelete: (id: string) => void;
  onUpdate: (id: string, x: number, y: number) => void;
  onUpdateColor: (id: string, color: string) => void;
  isHovered: boolean;
  locks: Set<VectorLockProperty>;
  onToggleLock: (prop: VectorLockProperty) => void;
}

export function VectorCard({
  vector,
  onDelete,
  onUpdate,
  onUpdateColor,
  isHovered,
  locks,
  onToggleLock,
}: VectorCardProps) {
  const { theme } = useTheme();
  const [xDisplay, setXDisplay] = useState(vector.x.toFixed(2));
  const [yDisplay, setYDisplay] = useState(vector.y.toFixed(2));
  const [xInvalid, setXInvalid] = useState(false);
  const [yInvalid, setYInvalid] = useState(false);
  const [isEditingX, setIsEditingX] = useState(false);
  const [isEditingY, setIsEditingY] = useState(false);
  const [isEditingMag, setIsEditingMag] = useState(false);
  const [isEditingAngle, setIsEditingAngle] = useState(false);

  const mag = magnitude({ x: vector.x, y: vector.y });
  const angle = angleDeg({ x: vector.x, y: vector.y });

  const [magDisplay, setMagDisplay] = useState(mag.toFixed(2));
  const [angleDisplay, setAngleDisplay] = useState(angle.toFixed(1));

  // Keep display in sync when the vector value changes externally (not while editing)
  useEffect(() => {
    if (!isEditingX) setXDisplay(vector.x.toFixed(2));
  }, [vector.x, isEditingX]);
  useEffect(() => {
    if (!isEditingY) setYDisplay(vector.y.toFixed(2));
  }, [vector.y, isEditingY]);
  useEffect(() => {
    if (!isEditingMag) setMagDisplay(mag.toFixed(2));
  }, [mag, isEditingMag]);
  useEffect(() => {
    if (!isEditingAngle) setAngleDisplay(angle.toFixed(1));
  }, [angle, isEditingAngle]);

  // Debounce timers per input
  const xTimer = useRef<number | null>(null);
  const yTimer = useRef<number | null>(null);

  const handleXChange = (value: string) => {
    setXDisplay(value);
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      setXInvalid(true);
      if (xTimer.current !== null) clearTimeout(xTimer.current);
      xTimer.current = null;
      return;
    }

    setXInvalid(false);
    if (xTimer.current !== null) clearTimeout(xTimer.current);
    xTimer.current = window.setTimeout(() => {
      onUpdate(vector.id, parsed, vector.y);
      xTimer.current = null;
    }, 300);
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
    }, 300);
  };

  const handleMagChange = (value: string) => {
    setMagDisplay(value);
    const parsedMag = parseFloat(value);
    if (!isNaN(parsedMag) && parsedMag >= 0) {
      const currentAngle = (angle * Math.PI) / 180;
      onUpdate(vector.id, parsedMag * Math.cos(currentAngle), parsedMag * Math.sin(currentAngle));
    }
  };

  const handleAngleChange = (value: string) => {
    setAngleDisplay(value);
    const parsedAngle = parseFloat(value);
    if (!isNaN(parsedAngle)) {
      const currentMag = mag;
      onUpdate(
        vector.id,
        currentMag * Math.cos((parsedAngle * Math.PI) / 180),
        currentMag * Math.sin((parsedAngle * Math.PI) / 180)
      );
    }
  };

  /** Shared lock toggle button */
  function LockButton({ prop }: { prop: VectorLockProperty }) {
    const isLocked = locks.has(prop);
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleLock(prop);
        }}
        className="flex items-center justify-center w-5 h-5 rounded transition-all duration-200 flex-shrink-0"
        style={{
          color: isLocked ? '#ffd978ff' : theme.textSecondary,
          opacity: isLocked ? 2 : 1,
          filter: isLocked ? 'drop-shadow(0 0 3px #ffd978ff)' : 'none',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.opacity = '1';
          if (!isLocked) e.currentTarget.style.color = theme.textPrimary;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = isLocked ? '1' : '0.65';
          e.currentTarget.style.color = isLocked ? '#ffd978ff' : theme.textSecondary;
        }}
        title={isLocked ? `Unlock ${prop}` : `Lock ${prop} during drag`}
        aria-label={isLocked ? `Unlock ${prop}` : `Lock ${prop}`}
      >
        {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
      </button>
    );
  }

  return (
    <div
      className={`rounded-xl p-3 transition-all duration-300 ${isHovered ? 'opacity-100 shadow-md scale-[1.01] z-10 relative' : 'opacity-85 shadow-sm scale-100 z-0'}`}
      style={{
        backgroundColor: theme.cardBg + 'e6',
        borderLeft: `4px solid ${vector.color}`,
        borderTop: `1px solid ${theme.sidebarBorder}`,
        borderRight: `1px solid ${theme.sidebarBorder}`,
        borderBottom: `1px solid ${theme.sidebarBorder}`,
      }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-2">
        <span className="font-bold text-sm" style={{ color: vector.color }}>
          Vector {vector.name}
        </span>
        <div className="flex items-center gap-1.5">
          <label
            className="cursor-pointer w-3 h-3 rounded-full border transition-colors"
            style={{ backgroundColor: vector.color, borderColor: theme.textMuted }}
            title="Change color"
          >
            <input
              type="color"
              value={vector.color}
              onChange={(e) => onUpdateColor(vector.id, e.target.value)}
              className="opacity-0 w-0 h-0 pointer-events-none"
            />
          </label>
          <button
            onClick={() => onDelete(vector.id)}
            className="transition-colors"
            style={{ color: theme.textMuted }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
            onMouseLeave={(e) => (e.currentTarget.style.color = theme.textMuted)}
            aria-label={`Delete ${vector.name}`}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Input fields */}
      <div className="flex gap-2 mb-2">
        {(['x', 'y'] as const).map((axis) => {
          const display = axis === 'x' ? xDisplay : yDisplay;
          const invalid = axis === 'x' ? xInvalid : yInvalid;
          const handleChange = axis === 'x' ? handleXChange : handleYChange;
          const lockProp: VectorLockProperty = axis;
          const isLocked = locks.has(lockProp);

          return (
            <div key={axis} className="flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <label className="block text-xs font-mono" style={{ color: theme.textSecondary }}>
                  {axis.toUpperCase()}
                </label>
                <LockButton prop={lockProp} />
              </div>
              <input
                type="text"
                value={display}
                onFocus={() => (axis === 'x' ? setIsEditingX(true) : setIsEditingY(true))}
                onChange={(e) => handleChange(e.target.value)}
                onBlur={() => {
                  axis === 'x' ? setIsEditingX(false) : setIsEditingY(false);
                  if (axis === 'x') setXInvalid(false);
                  else setYInvalid(false);
                }}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                style={{
                  backgroundColor: isLocked ? theme.inputBg + '80' : theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  borderColor: invalid ? '#ef4444' : isLocked ? '#f59e0b50' : 'transparent',
                  borderWidth: invalid || isLocked ? '1px' : 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Info row */}
      <div className="flex gap-2 text-xs font-mono" style={{ color: theme.textSecondary }}>
        <div className="flex-1 flex items-center gap-1">
          <LockButton prop="norm" />
          <span>|{vector.name}|:</span>
          <input
            type="text"
            value={magDisplay}
            onFocus={() => setIsEditingMag(true)}
            onBlur={() => setIsEditingMag(false)}
            onChange={(e) => handleMagChange(e.target.value)}
            className="w-full px-1 py-0.5 rounded outline-none text-right focus:ring-1 focus:ring-[#4ecdc4]"
            style={{
              backgroundColor: locks.has('norm') ? theme.inputBg + '80' : theme.inputBg,
              color: theme.inputText,
              borderColor: locks.has('norm') ? '#f59e0b50' : 'transparent',
              borderWidth: locks.has('norm') ? '1px' : 0,
              borderStyle: 'solid',
            }}
          />
        </div>
        <div className="flex-1 flex items-center gap-1">
          <LockButton prop="angle" />
          <span>&theta;:</span>
          <input
            type="text"
            value={angleDisplay}
            onFocus={() => setIsEditingAngle(true)}
            onBlur={() => setIsEditingAngle(false)}
            onChange={(e) => handleAngleChange(e.target.value)}
            className="w-full px-1 py-0.5 rounded outline-none text-right focus:ring-1 focus:ring-[#4ecdc4]"
            style={{
              backgroundColor: locks.has('angle') ? theme.inputBg + '80' : theme.inputBg,
              color: theme.inputText,
              borderColor: locks.has('angle') ? '#f59e0b50' : 'transparent',
              borderWidth: locks.has('angle') ? '1px' : 0,
              borderStyle: 'solid',
            }}
          />
          <span>&deg;</span>
        </div>
      </div>
    </div>
  );
}
