import { Minus, Plus } from 'lucide-react';

interface ZoomControlsProps {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  is3D?: boolean;
}

export function ZoomControls({ scale, onZoomIn, onZoomOut, onReset, is3D }: ZoomControlsProps) {
  return (
    <div className="rounded-lg p-3" style={{ backgroundColor: '#252545' }}>
      {/* Zoom row */}
      <div className="flex items-center justify-center gap-2 mb-2">
        <span
          className="text-xs font-medium"
          style={{ color: '#c8c8d8' }}
        >
          Zoom:
        </span>

        <button
          onClick={onZoomOut}
          className="flex items-center justify-center w-6 h-6 rounded transition-colors hover:bg-[#3a3a5a]"
          aria-label="Zoom out"
          style={{ backgroundColor: '#2a2a4a', color: '#c8c8d8' }}
        >
          <Minus size={14} />
        </button>

        {!is3D && (
          <span
            className="text-xs font-mono min-w-10 text-center"
            style={{ color: '#c8c8d8' }}
          >
            {scale.toFixed(1)}x
          </span>
        )}

        <button
          onClick={onZoomIn}
          className="flex items-center justify-center w-6 h-6 rounded transition-colors hover:bg-[#3a3a5a]"
          aria-label="Zoom in"
          style={{ backgroundColor: '#2a2a4a', color: '#c8c8d8' }}
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Reset button */}
      <button
        onClick={onReset}
        className="w-full py-1.5 rounded text-xs font-medium transition-colors hover:bg-[#3a3a5a] mb-2"
        style={{ backgroundColor: '#2a2a4a', color: '#c8c8d8' }}
      >
        Reset View
      </button>

      {/* Hint */}
      <p
        className="text-center text-xs"
        style={{ color: '#666', fontSize: '0.65rem' }}
      >
        Scroll to zoom &bull; Drag grid to pan
      </p>
    </div>
  );
}
