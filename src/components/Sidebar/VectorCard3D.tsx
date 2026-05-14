import { useRef, useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Vector3D } from '../../types/index';
import { magnitude, sphericalAngles } from '../../lib/math/vector3d';
import { useTheme } from '../../lib/ThemeContext';

interface VectorCard3DProps {
  vector: Vector3D;
  onDelete: (id: string) => void;
  onUpdate: (id: string, x: number, y: number, z: number) => void;
  onUpdateColor: (id: string, color: string) => void;
  isHovered: boolean;
}

export function VectorCard3D({
  vector,
  onDelete,
  onUpdate,
  onUpdateColor,
  isHovered,
}: VectorCard3DProps) {
  const { theme } = useTheme();
  const [xDisplay, setXDisplay] = useState(vector.x.toFixed(2));
  const [yDisplay, setYDisplay] = useState(vector.y.toFixed(2));
  const [zDisplay, setZDisplay] = useState(vector.z.toFixed(2));

  const [xInvalid, setXInvalid] = useState(false);
  const [yInvalid, setYInvalid] = useState(false);
  const [zInvalid, setZInvalid] = useState(false);

  useEffect(() => {
    setXDisplay(vector.x.toFixed(2));
  }, [vector.x]);
  useEffect(() => {
    setYDisplay(vector.y.toFixed(2));
  }, [vector.y]);
  useEffect(() => {
    setZDisplay(vector.z.toFixed(2));
  }, [vector.z]);

  const mag = magnitude({ x: vector.x, y: vector.y, z: vector.z });
  const { azimuth, elevation } = sphericalAngles({ x: vector.x, y: vector.y, z: vector.z });

  const [magDisplay, setMagDisplay] = useState(mag.toFixed(2));
  const [aziDisplay, setAziDisplay] = useState(azimuth.toFixed(1));
  const [eleDisplay, setEleDisplay] = useState(elevation.toFixed(1));

  useEffect(() => {
    setMagDisplay(mag.toFixed(2));
  }, [mag]);
  useEffect(() => {
    setAziDisplay(azimuth.toFixed(1));
  }, [azimuth]);
  useEffect(() => {
    setEleDisplay(elevation.toFixed(1));
  }, [elevation]);

  const xTimer = useRef<number | null>(null);
  const yTimer = useRef<number | null>(null);
  const zTimer = useRef<number | null>(null);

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
  };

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
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="font-bold text-sm" style={{ color: vector.color }}>
          {vector.name}
        </span>
        <div className="flex items-center gap-1.5">
          <label
            className="cursor-pointer w-3 h-3 rounded-full border border-gray-600 hover:border-gray-400 transition-colors"
            style={{ backgroundColor: vector.color }}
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
            className="text-gray-500 hover:text-red-400 transition-colors"
            aria-label={`Delete ${vector.name}`}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Input fields — x, y, z */}
      <div className="flex gap-2 mb-2">
        {(['x', 'y', 'z'] as const).map((axis) => {
          const display = axis === 'x' ? xDisplay : axis === 'y' ? yDisplay : zDisplay;
          const invalid = axis === 'x' ? xInvalid : axis === 'y' ? yInvalid : zInvalid;
          const timer = axis === 'x' ? xTimer : axis === 'y' ? yTimer : zTimer;
          const setDisp = axis === 'x' ? setXDisplay : axis === 'y' ? setYDisplay : setZDisplay;
          const setInv = axis === 'x' ? setXInvalid : axis === 'y' ? setYInvalid : setZInvalid;

          return (
            <div key={axis} className="flex-1">
              <label
                className="block text-xs font-mono mb-0.5"
                style={{ color: theme.textSecondary }}
              >
                {axis.toUpperCase()}
              </label>
              <input
                type="text"
                value={display}
                onChange={(e) => debouncedUpdate(axis, e.target.value, setDisp, setInv, timer)}
                onBlur={() => setInv(false)}
                className="w-full px-2 py-1 rounded text-right outline-none focus:ring-1 focus:ring-[#4ecdc4]"
                style={{
                  backgroundColor: theme.inputBg,
                  color: theme.inputText,
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  borderColor: invalid ? '#712525' : 'transparent',
                  borderWidth: invalid ? '1px' : 0,
                  borderStyle: 'solid',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Info row — magnitude + spherical angles */}
      <div className="flex gap-1.5 text-xs font-mono" style={{ color: theme.textSecondary }}>
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <span className="w-6 shrink-0 text-right text-[10px]">|v|:</span>
            <input
              type="text"
              value={magDisplay}
              onChange={(e) => handlePolarChange('mag', e.target.value)}
              className="w-full px-1 py-0.5 rounded outline-none text-right focus:ring-1 focus:ring-[#4ecdc4]"
              style={{ backgroundColor: theme.inputBg, color: theme.inputText }}
            />
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <span className="w-6 shrink-0 text-right text-[10px]">az:</span>
            <input
              type="text"
              value={aziDisplay}
              onChange={(e) => handlePolarChange('azi', e.target.value)}
              className="w-full px-1 py-0.5 rounded outline-none text-right focus:ring-1 focus:ring-[#4ecdc4]"
              style={{ backgroundColor: theme.inputBg, color: theme.inputText }}
            />
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <span className="w-6 shrink-0 text-right text-[10px]">el:</span>
            <input
              type="text"
              value={eleDisplay}
              onChange={(e) => handlePolarChange('ele', e.target.value)}
              className="w-full px-1 py-0.5 rounded outline-none text-right focus:ring-1 focus:ring-[#4ecdc4]"
              style={{ backgroundColor: theme.inputBg, color: theme.inputText }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
