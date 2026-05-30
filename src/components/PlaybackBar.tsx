'use client';

import { useCallback, useRef, useEffect, useState } from 'react';
import { Play, Pause, Rewind } from 'lucide-react';
import type { LerpMode } from '../lib/engine/LerpEngine';
import type { CanvasTheme } from '../lib/renderer/types';
import type { AnimationType } from '../types/index';

interface PlaybackBarProps {
  t: number;
  mode: LerpMode;
  animationType: AnimationType;
  onTChange: (t: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onRewind: () => void;
  onAnimationTypeChange: (type: AnimationType) => void;
  canvasTheme?: CanvasTheme;
}

const ANIMATION_TYPE_OPTIONS: { value: AnimationType; label: string }[] = [
  { value: 'origin_to_result', label: 'Default' },
  { value: 'tip_to_tail', label: 'Tip-to-Tail' },
  { value: 'matrix_transform', label: 'Matrix Transform' },
];

export default function PlaybackBar({
  t,
  mode,
  animationType,
  onTChange,
  onPlay,
  onPause,
  onRewind,
  onAnimationTypeChange,
  canvasTheme,
}: PlaybackBarProps) {
  // Throttled display value — updates at ~24fps to avoid layout thrash
  const [displayT, setDisplayT] = useState(t);
  const lastUpdateRef = useRef(0);
  const THROTTLE_MS = 42; // ~24fps

  useEffect(() => {
    const now = performance.now();
    if (now - lastUpdateRef.current >= THROTTLE_MS) {
      setDisplayT(t);
      lastUpdateRef.current = now;
    }
  }, [t]);

  // Always sync when idle (no animation running)
  useEffect(() => {
    if (mode === 'idle') setDisplayT(t);
  }, [mode, t]);

  const handleSliderInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseFloat(e.target.value);
      onTChange(val);
    },
    [onTChange]
  );

  const handleAnimationTypeChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onAnimationTypeChange(e.target.value as AnimationType);
    },
    [onAnimationTypeChange]
  );



  const isAnimating = mode === 'animating' || mode === 'animating_slide';
  const isAtEnd = t >= 1 - 1e-6;
  const isAtStart = t <= 1e-6;

  const bg = canvasTheme?.canvasBg ?? '#1a202c';
  const border = canvasTheme?.gridMajor ?? '#4a5568';
  const text = canvasTheme?.tickLabelColor ?? '#a0aec0';
  const accent = canvasTheme?.axisColor ?? '#e2e8f0';

  return (
    <div
      className="absolute bottom-0 left-0 right-0 z-10 flex items-center gap-3 px-4 py-2 select-none"
      style={{
        backgroundColor: `${bg}ee`,
        borderTop: `1px solid ${border}44`,
        backdropFilter: 'blur(8px)',
      }}
    >
      {/* Rewind */}
      <button
        onClick={onRewind}
        disabled={isAtStart && mode === 'idle'}
        className="p-1 rounded transition-opacity hover:opacity-80 disabled:opacity-30"
        style={{ color: accent }}
        aria-label="Rewind"
        title="Rewind to start"
      >
        <Rewind size={16} />
      </button>

      {/* Play / Pause */}
      <button
        onClick={isAnimating ? onPause : onPlay}
        disabled={!isAnimating && isAtEnd}
        className="p-1 rounded transition-opacity hover:opacity-80 disabled:opacity-30"
        style={{ color: accent }}
        aria-label={isAnimating ? 'Pause' : 'Play'}
        title={isAnimating ? 'Pause animation' : 'Play animation'}
      >
        {isAnimating ? <Pause size={16} /> : <Play size={16} />}
      </button>

      {/* Slider */}
      <input
        type="range"
        min={0}
        max={1}
        step={0.001}
        value={t}
        onChange={handleSliderInput}
        className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          accentColor: accent,
          backgroundColor: border,
        }}
        aria-label="Interpolation factor t"
      />

      {/* Animation Type Dropdown */}
      <select
        value={animationType}
        onChange={handleAnimationTypeChange}
        className="px-2 py-1 rounded text-xs border cursor-pointer shrink-0"
        style={{
          backgroundColor: bg,
          color: text,
          borderColor: border,
        }}
        aria-label="Animation type"
        title="Select animation type"
      >
        {ANIMATION_TYPE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>



      {/* t value display */}
      <span
        className="font-mono text-xs tabular-nums w-14 text-right shrink-0"
        style={{ color: text }}
      >
        t = {displayT.toFixed(3)}
      </span>
    </div>
  );
}