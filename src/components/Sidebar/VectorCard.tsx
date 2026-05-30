import React, { useRef, useState, useEffect } from 'react';
import { X, Lock, Unlock, Eye, EyeOff, ChevronDown, ChevronRight } from 'lucide-react';
import type { Vector2D, VectorLockProperty } from '../../types/index';
import { magnitude, angleDeg } from '../../lib/math/vector2d';
import { useTheme } from '../../lib/ThemeContext';

interface VectorCardProps {
  vector: Vector2D;
  onDelete: (id: string) => void;
  onUpdate: (id: string, x: number, y: number) => void;
  onUpdateColor: (id: string, color: string) => void;
  onToggleVisibility: (id: string) => void;
  isHovered: boolean;
  locks: Set<VectorLockProperty>;
  onToggleLock: (prop: VectorLockProperty) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const VectorCard = React.memo(function VectorCard({
  vector,
  onDelete,
  onUpdate,
  onUpdateColor,
  onToggleVisibility,
  isHovered,
  locks,
  onToggleLock,
  isExpanded,
  onToggleExpand,
}: VectorCardProps) {
  const { theme } = useTheme();
  const isVisible = vector.visible !== false;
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
  const polarTimer = useRef<number | null>(null);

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

  const debouncedPolarUpdate = (type: 'mag' | 'angle', value: string) => {
    if (type === 'mag') setMagDisplay(value);
    if (type === 'angle') setAngleDisplay(value);

    const parsed = parseFloat(value);
    if (isNaN(parsed)) return;

    if (polarTimer.current !== null) clearTimeout(polarTimer.current);
    polarTimer.current = window.setTimeout(() => {
      let m = mag;
      let a = (angle * Math.PI) / 180;

      if (type === 'mag') {
        if (parsed < 0) return;
        m = parsed;
      }
      if (type === 'angle') {
        a = (parsed * Math.PI) / 180;
      }

      onUpdate(vector.id, m * Math.cos(a), m * Math.sin(a));
      polarTimer.current = null;
    }, 300);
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
      className={`rounded-xl p-3 transition-all duration-300 ${isHovered ? 'opacity-100 z-10 relative' : 'opacity-85 shadow-sm scale-100 z-0'}`}
      style={{
        backgroundColor: isHovered ? theme.cardBg : theme.cardBg + 'e6',
        borderLeft: `4px solid ${isVisible ? vector.color : vector.color + '44'}`,
        boxShadow: isHovered ? `0 0 20px ${vector.color}60` : 'none',
        transform: isHovered ? 'scale(1.02) translateX(4px)' : 'none',
        borderTop: `1px solid ${theme.sidebarBorder}`,
        borderRight: `1px solid ${theme.sidebarBorder}`,
        borderBottom: `1px solid ${theme.sidebarBorder}`,
        opacity: isVisible ? undefined : 0.5,
      }}
    >
      {/* Header row */}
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
          <span className="font-bold text-base" style={{ color: vector.color }}>
            {vector.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisibility(vector.id);
            }}
            className="transition-colors"
            style={{ color: isVisible ? theme.textSecondary : theme.textMuted }}
            onMouseEnter={(e) => (e.currentTarget.style.color = theme.textPrimary)}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = isVisible ? theme.textSecondary : theme.textMuted)
            }
            title={isVisible ? 'Hide vector' : 'Show vector'}
            aria-label={isVisible ? `Hide ${vector.name}` : `Show ${vector.name}`}
          >
            {isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
          <label
            className="cursor-pointer w-3 h-3 rounded-full border transition-colors"
            style={{ backgroundColor: vector.color, borderColor: theme.textMuted }}
            title="Change color"
          >
            <input
              type="color"
              value={vector.color}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onUpdateColor(vector.id, e.target.value)}
              className="opacity-0 w-0 h-0 pointer-events-none"
            />
          </label>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(vector.id);
            }}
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

      {/* Collapsible Content */}
      {isExpanded && (
        <>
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
                    <label
                      className="block text-sm font-mono"
                      style={{ color: theme.textSecondary }}
                    >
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
                      fontSize: '0.9rem',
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
          <div className="flex gap-2">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <label className="block text-sm font-mono" style={{ color: theme.textSecondary }}>
                  ‖{vector.name}‖
                </label>
                <LockButton prop="norm" />
              </div>
              <input
                type="text"
                value={magDisplay}
                onFocus={() => setIsEditingMag(true)}
                onBlur={() => setIsEditingMag(false)}
                onChange={(e) => debouncedPolarUpdate('mag', e.target.value)}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                style={{
                  backgroundColor: locks.has('norm') ? theme.inputBg + '80' : theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.9rem',
                  fontFamily: 'monospace',
                  borderColor: locks.has('norm') ? '#f59e0b50' : 'transparent',
                  borderWidth: locks.has('norm') ? '1px' : 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <label className="block text-sm font-mono" style={{ color: theme.textSecondary }}>
                  &theta; (&deg;)
                </label>
                <LockButton prop="angle" />
              </div>
              <input
                type="text"
                value={angleDisplay}
                onFocus={() => setIsEditingAngle(true)}
                onBlur={() => setIsEditingAngle(false)}
                onChange={(e) => debouncedPolarUpdate('angle', e.target.value)}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                style={{
                  backgroundColor: locks.has('angle') ? theme.inputBg + '80' : theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.9rem',
                  fontFamily: 'monospace',
                  borderColor: locks.has('angle') ? '#f59e0b50' : 'transparent',
                  borderWidth: locks.has('angle') ? '1px' : 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
});
