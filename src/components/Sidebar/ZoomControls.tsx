import { Minus, Plus } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

interface ZoomControlsProps {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  is3D?: boolean;
  compact?: boolean;
}

export function ZoomControls({ scale, onZoomIn, onZoomOut, onReset, is3D, compact }: ZoomControlsProps) {
  const { theme } = useTheme();

  if (compact) {
    // Compact mode for sidebar - just zoom buttons
    return (
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={onZoomOut}
          className="flex items-center justify-center w-7 h-7 rounded transition-colors"
          aria-label="Zoom out"
          style={{ backgroundColor: theme.controlBg, color: theme.textPrimary }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
        >
          <Minus size={14} />
        </button>

        {!is3D && (
          <span
            className="text-xs font-mono min-w-12 text-center"
            style={{ color: theme.textPrimary }}
          >
            {scale.toFixed(1)}x
          </span>
        )}

        <button
          onClick={onZoomIn}
          className="flex items-center justify-center w-7 h-7 rounded transition-colors"
          aria-label="Zoom in"
          style={{ backgroundColor: theme.controlBg, color: theme.textPrimary }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
        >
          <Plus size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-lg p-3" style={{ backgroundColor: theme.cardBg }}>
      {/* Zoom row */}
      <div className="flex items-center justify-center gap-2 mb-2">
        <span
          className="text-xs font-medium"
          style={{ color: theme.textPrimary }}
        >
          Zoom:
        </span>

        <button
          onClick={onZoomOut}
          className="flex items-center justify-center w-6 h-6 rounded transition-colors"
          aria-label="Zoom out"
          style={{ backgroundColor: theme.controlBg, color: theme.textPrimary }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
        >
          <Minus size={14} />
        </button>

        {!is3D && (
          <span
            className="text-xs font-mono min-w-10 text-center"
            style={{ color: theme.textPrimary }}
          >
            {scale.toFixed(1)}x
          </span>
        )}

        <button
          onClick={onZoomIn}
          className="flex items-center justify-center w-6 h-6 rounded transition-colors"
          aria-label="Zoom in"
          style={{ backgroundColor: theme.controlBg, color: theme.textPrimary }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Reset button */}
      <button
        onClick={onReset}
        className="w-full py-1.5 rounded text-xs font-medium transition-colors mb-2"
        style={{ backgroundColor: theme.controlBg, color: theme.textPrimary }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
      >
        Reset View
      </button>

      {/* Hint */}
      <p
        className="text-center text-xs"
        style={{ color: theme.textMuted, fontSize: '0.65rem' }}
      >
        Scroll to zoom &bull; Drag grid to pan
      </p>
    </div>
  );
}
