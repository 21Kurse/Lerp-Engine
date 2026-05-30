import React, { useRef, useState, useEffect } from 'react';
import { X, Eye, EyeOff, ChevronDown, ChevronRight } from 'lucide-react';
import type { Vector3D } from '../../types/index';
import { magnitude, sphericalAngles } from '../../lib/math/vector3d';
import { useTheme } from '../../lib/ThemeContext';
import { ScrubbableLabel } from './ScrubbableLabel';

interface VectorCard3DProps {
  vector: Vector3D;
  onDelete: (id: string) => void;
  onUpdate: (id: string, x: number, y: number, z: number) => void;
  onUpdateColor: (id: string, color: string) => void;
  onToggleVisibility: (id: string) => void;
  isHovered: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const VectorCard3D = React.memo(function VectorCard3D({
  vector,
  onDelete,
  onUpdate,
  onUpdateColor,
  onToggleVisibility,
  isHovered,
  isExpanded,
  onToggleExpand,
}: VectorCard3DProps) {
  const { theme } = useTheme();
  const isVisible = vector.visible !== false;
  const [xDisplay, setXDisplay] = useState(vector.x.toFixed(2));
  const [yDisplay, setYDisplay] = useState(vector.y.toFixed(2));
  const [zDisplay, setZDisplay] = useState(vector.z.toFixed(2));

  const [xInvalid, setXInvalid] = useState(false);
  const [yInvalid, setYInvalid] = useState(false);
  const [zInvalid, setZInvalid] = useState(false);

  const [isEditingX, setIsEditingX] = useState(false);
  const [isEditingY, setIsEditingY] = useState(false);
  const [isEditingZ, setIsEditingZ] = useState(false);
  const [isEditingMag, setIsEditingMag] = useState(false);
  const [isEditingAzi, setIsEditingAzi] = useState(false);
  const [isEditingEle, setIsEditingEle] = useState(false);

  const mag = magnitude({ x: vector.x, y: vector.y, z: vector.z });
  const { azimuth, elevation } = sphericalAngles({ x: vector.x, y: vector.y, z: vector.z });

  const [magDisplay, setMagDisplay] = useState(mag.toFixed(2));
  const [aziDisplay, setAziDisplay] = useState(azimuth.toFixed(1));
  const [eleDisplay, setEleDisplay] = useState(elevation.toFixed(1));

  // Sync display when vector changes externally (not while editing)
  useEffect(() => {
    if (!isEditingX) setXDisplay(vector.x.toFixed(2));
  }, [vector.x, isEditingX]);
  useEffect(() => {
    if (!isEditingY) setYDisplay(vector.y.toFixed(2));
  }, [vector.y, isEditingY]);
  useEffect(() => {
    if (!isEditingZ) setZDisplay(vector.z.toFixed(2));
  }, [vector.z, isEditingZ]);
  useEffect(() => {
    if (!isEditingMag) setMagDisplay(mag.toFixed(2));
  }, [mag, isEditingMag]);
  useEffect(() => {
    if (!isEditingAzi) setAziDisplay(azimuth.toFixed(1));
  }, [azimuth, isEditingAzi]);
  useEffect(() => {
    if (!isEditingEle) setEleDisplay(elevation.toFixed(1));
  }, [elevation, isEditingEle]);

  const xTimer = useRef<number | null>(null);
  const yTimer = useRef<number | null>(null);
  const zTimer = useRef<number | null>(null);
  const polarTimer = useRef<number | null>(null);

  const debouncedUpdate = (
    axis: 'x' | 'y' | 'z',
    value: string,
    setDisplay: (v: string) => void,
    setInvalid: (v: boolean) => void,
    timerRef: React.MutableRefObject<number | null>
  ) => {
    setDisplay(value);
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      setInvalid(true);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = null;
      return;
    }

    setInvalid(false);
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const v = { x: vector.x, y: vector.y, z: vector.z };
      v[axis] = parsed;
      onUpdate(vector.id, v.x, v.y, v.z);
      timerRef.current = null;
    }, 300);
  };

  const handlePolarChange = (type: 'mag' | 'azi' | 'ele', value: string) => {
    if (type === 'mag') setMagDisplay(value);
    if (type === 'azi') setAziDisplay(value);
    if (type === 'ele') setEleDisplay(value);

    const parsed = parseFloat(value);
    if (isNaN(parsed)) return;

    if (polarTimer.current !== null) clearTimeout(polarTimer.current);
    polarTimer.current = window.setTimeout(() => {
      let m = mag;
      let az = (azimuth * Math.PI) / 180;
      let el = (elevation * Math.PI) / 180;

      if (type === 'mag') {
        if (parsed < 0) return;
        m = parsed;
      }
      if (type === 'azi') az = (parsed * Math.PI) / 180;
      if (type === 'ele') el = (parsed * Math.PI) / 180;

      const newX = m * Math.cos(el) * Math.cos(az);
      const newY = m * Math.cos(el) * Math.sin(az);
      const newZ = m * Math.sin(el);

      onUpdate(vector.id, newX, newY, newZ);
      polarTimer.current = null;
    }, 300);
  };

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
            className="cursor-pointer w-3 h-3 rounded-full border border-gray-600 hover:border-gray-400 transition-colors"
            style={{ backgroundColor: vector.color }}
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
            className="text-gray-500 hover:text-red-400 transition-colors"
            aria-label={`Delete ${vector.name}`}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Collapsible Content */}
      {isExpanded && (
        <>
          {/* Input fields — x, y, z */}
          <div className="flex gap-2 mb-2">
            {(['x', 'y', 'z'] as const).map((axis) => {
              const display = axis === 'x' ? xDisplay : axis === 'y' ? yDisplay : zDisplay;
              const invalid = axis === 'x' ? xInvalid : axis === 'y' ? yInvalid : zInvalid;
              const timer = axis === 'x' ? xTimer : axis === 'y' ? yTimer : zTimer;
              const setDisp = axis === 'x' ? setXDisplay : axis === 'y' ? setYDisplay : setZDisplay;
              const setInv = axis === 'x' ? setXInvalid : axis === 'y' ? setYInvalid : setZInvalid;
              const setEditing =
                axis === 'x' ? setIsEditingX : axis === 'y' ? setIsEditingY : setIsEditingZ;

              return (
                <div key={axis} className="flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <ScrubbableLabel
                      label={axis.toUpperCase()}
                      className="block text-sm font-mono"
                      style={{ color: theme.textSecondary }}
                      step={0.1}
                      onScrub={(delta) => {
                        const parsed = parseFloat(display);
                        if (!isNaN(parsed)) {
                          const newVal = (parsed + delta).toFixed(2);
                          debouncedUpdate(axis, newVal, setDisp, setInv, timer);
                        }
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    value={display}
                    onFocus={() => setEditing(true)}
                    onChange={(e) => debouncedUpdate(axis, e.target.value, setDisp, setInv, timer)}
                    onBlur={() => {
                      setEditing(false);
                      setInv(false);
                    }}
                    className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                    style={{
                      backgroundColor: theme.inputBg,
                      color: theme.inputText,
                      fontSize: '0.9rem',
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

          {/* Info row — magnitude + spherical angles */}
          <div className="flex gap-2">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <ScrubbableLabel
                  label={`‖${vector.name}‖`}
                  className="block text-sm font-mono"
                  style={{ color: theme.textSecondary }}
                  step={0.1}
                  onScrub={(delta) => {
                    const parsed = parseFloat(magDisplay);
                    if (!isNaN(parsed)) {
                      const newVal = Math.max(0, parsed + delta).toFixed(2);
                      handlePolarChange('mag', newVal);
                    }
                  }}
                />
              </div>
              <input
                type="text"
                value={magDisplay}
                onFocus={() => setIsEditingMag(true)}
                onBlur={() => setIsEditingMag(false)}
                onChange={(e) => handlePolarChange('mag', e.target.value)}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                style={{
                  backgroundColor: theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.9rem',
                  fontFamily: 'monospace',
                  borderColor: 'transparent',
                  borderWidth: 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <ScrubbableLabel
                  label="φ (°)"
                  title="Azimuth (xy-plane angle)"
                  className="block text-sm font-mono"
                  style={{ color: theme.textSecondary }}
                  step={1}
                  onScrub={(delta) => {
                    const parsed = parseFloat(aziDisplay);
                    if (!isNaN(parsed)) {
                      const newVal = (parsed + delta).toFixed(1);
                      handlePolarChange('azi', newVal);
                    }
                  }}
                />
              </div>
              <input
                type="text"
                value={aziDisplay}
                onFocus={() => setIsEditingAzi(true)}
                onBlur={() => setIsEditingAzi(false)}
                onChange={(e) => handlePolarChange('azi', e.target.value)}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                style={{
                  backgroundColor: theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.9rem',
                  fontFamily: 'monospace',
                  borderColor: 'transparent',
                  borderWidth: 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <ScrubbableLabel
                  label="θ (°)"
                  title="Elevation (angle from xy-plane)"
                  className="block text-sm font-mono"
                  style={{ color: theme.textSecondary }}
                  step={1}
                  onScrub={(delta) => {
                    const parsed = parseFloat(eleDisplay);
                    if (!isNaN(parsed)) {
                      const newVal = (parsed + delta).toFixed(1);
                      handlePolarChange('ele', newVal);
                    }
                  }}
                />
              </div>
              <input
                type="text"
                value={eleDisplay}
                onFocus={() => setIsEditingEle(true)}
                onBlur={() => setIsEditingEle(false)}
                onChange={(e) => handlePolarChange('ele', e.target.value)}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1"
                style={{
                  backgroundColor: theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.9rem',
                  fontFamily: 'monospace',
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
});
