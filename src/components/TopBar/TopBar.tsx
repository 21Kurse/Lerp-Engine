'use client';

import { Sun, Moon, ZoomIn, ZoomOut, RotateCcw, Menu } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

interface TopBarProps {
  renderMode: '2d' | '3d';
  onToggleRenderMode: () => void;
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onToggleSidebar?: () => void;
  is3D?: boolean;
}

export function TopBar({
  renderMode,
  onToggleRenderMode,
  scale,
  onZoomIn,
  onZoomOut,
  onResetView,
  onToggleSidebar,
  is3D = false,
}: TopBarProps) {
  const { mode, theme, toggleTheme } = useTheme();
  const is3DMode = renderMode === '3d';

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-2 shadow-lg"
      style={{
        backgroundColor: theme.sidebarBg,
        borderBottom: `1px solid ${theme.sidebarBorder}`,
      }}
    >
      {/* Left section - Logo/Title */}
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-1.5 rounded transition-colors"
          style={{
            backgroundColor: theme.controlBg,
            color: theme.textPrimary,
          }}
          aria-label="Toggle menu"
        >
          <Menu size={18} />
        </button>

        <h1
          className="text-sm font-bold tracking-tight"
          style={{ color: theme.textPrimary }}
        >
          Demon-Lakha Vectors
        </h1>
      </div>

      {/* Center section - Mode toggle */}
      <div className="flex items-center gap-2">
        <span
          className="text-xs font-semibold uppercase hidden sm:inline"
          style={{ color: theme.textSecondary }}
        >
          Mode:
        </span>
        <button
          onClick={onToggleRenderMode}
          className="px-4 py-1.5 rounded text-xs font-bold transition-all duration-200"
          style={{
            backgroundColor: is3DMode ? theme.accentHighlight : theme.controlBg,
            color: is3DMode ? theme.sidebarBg : theme.textPrimary,
            border: `1px solid ${is3DMode ? theme.accentHighlight : theme.sidebarBorder}`,
          }}
          onMouseEnter={(e) => {
            if (!is3DMode) e.currentTarget.style.backgroundColor = theme.controlHoverBg;
          }}
          onMouseLeave={(e) => {
            if (!is3DMode) e.currentTarget.style.backgroundColor = theme.controlBg;
          }}
        >
          {is3DMode ? '3D' : '2D'}
        </button>
      </div>

      {/* Right section - Zoom controls & Theme */}
      <div className="flex items-center gap-2">
        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={onZoomOut}
            className="flex items-center justify-center w-7 h-7 rounded transition-colors"
            aria-label="Zoom out"
            style={{
              backgroundColor: theme.controlBg,
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
          >
            <ZoomOut size={14} />
          </button>

          <span
            className="text-xs font-mono min-w-12 text-center hidden sm:inline"
            style={{ color: theme.textPrimary }}
          >
            {scale.toFixed(1)}x
          </span>

          <button
            onClick={onZoomIn}
            className="flex items-center justify-center w-7 h-7 rounded transition-colors"
            aria-label="Zoom in"
            style={{
              backgroundColor: theme.controlBg,
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
          >
            <ZoomIn size={14} />
          </button>

          <button
            onClick={onResetView}
            className="flex items-center justify-center w-7 h-7 rounded transition-colors ml-1"
            aria-label="Reset view"
            title="Reset view"
            style={{
              backgroundColor: theme.controlBg,
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
          >
            <RotateCcw size={14} />
          </button>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="ml-2 p-1.5 rounded-lg transition-all duration-300"
          style={{
            backgroundColor: theme.controlBg,
            color: theme.textPrimary,
            border: `1px solid ${theme.sidebarBorder}`,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {mode === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
      </div>
    </div>
  );
}
