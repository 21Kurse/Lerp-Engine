'use client';

import React from 'react';
import { Sun, Moon, ZoomIn, ZoomOut, RotateCcw, Menu, Sparkles, ZapOff } from 'lucide-react';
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
  animationsEnabled?: boolean;
  onToggleAnimations?: () => void;
}

export const TopBar = React.memo(function TopBar({
  renderMode,
  onToggleRenderMode,
  scale,
  onZoomIn,
  onZoomOut,
  onResetView,
  onToggleSidebar,
  is3D = false,
  animationsEnabled = true,
  onToggleAnimations,
}: TopBarProps) {
  const { mode, theme, toggleTheme } = useTheme();
  const is3DMode = renderMode === '3d';

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-2 shadow-lg backdrop-blur-md transition-colors duration-300"
      style={{
        backgroundColor: theme.sidebarBg + 'cc',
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

        <h1 className="text-sm font-bold tracking-tight" style={{ color: theme.textPrimary }}>
          LERP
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
        <div
          className="relative flex items-center p-1 rounded-full shadow-inner"
          style={{
            backgroundColor: theme.controlBg + 'aa',
            border: `1px solid ${theme.sidebarBorder}`,
          }}
        >
          {/* Animated slider pill */}
          <div
            className="absolute top-1 bottom-1 w-12 rounded-full transition-transform duration-300 ease-out shadow-sm"
            style={{
              backgroundColor: theme.accentHighlight,
              transform: is3DMode ? 'translateX(100%)' : 'translateX(0)',
            }}
          />
          <button
            onClick={() => {
              if (is3DMode) onToggleRenderMode();
            }}
            className="relative px-3 py-1 rounded-full text-xs font-bold transition-colors z-10 w-12 flex justify-center items-center"
            style={{ color: !is3DMode ? theme.sidebarBg : theme.textPrimary }}
            aria-label="Switch to 2D"
          >
            2D
          </button>
          <button
            onClick={() => {
              if (!is3DMode) onToggleRenderMode();
            }}
            className="relative px-3 py-1 rounded-full text-xs font-bold transition-colors z-10 w-12 flex justify-center items-center"
            style={{ color: is3DMode ? theme.sidebarBg : theme.textPrimary }}
            aria-label="Switch to 3D"
          >
            3D
          </button>
        </div>
      </div>

      {/* Right section - Zoom controls & Theme */}
      <div className="flex items-center gap-2">
        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={onZoomOut}
            className="flex items-center justify-center w-7 h-7 rounded transition-all active:scale-90"
            aria-label="Zoom out"
            style={{
              backgroundColor: theme.controlBg + 'aa',
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg + 'aa')}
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
            className="flex items-center justify-center w-7 h-7 rounded transition-all active:scale-90"
            aria-label="Zoom in"
            style={{
              backgroundColor: theme.controlBg + 'aa',
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg + 'aa')}
          >
            <ZoomIn size={14} />
          </button>

          <button
            onClick={onResetView}
            className="flex items-center justify-center w-7 h-7 rounded transition-all active:scale-90 ml-1"
            aria-label="Reset view"
            title="Reset view"
            style={{
              backgroundColor: theme.controlBg + 'aa',
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg + 'aa')}
          >
            <RotateCcw size={14} />
          </button>
        </div>

        {/* Animation toggle */}
        {onToggleAnimations && (
          <button
            onClick={onToggleAnimations}
            className="ml-2 p-1.5 rounded-lg transition-all duration-300 active:scale-90"
            style={{
              backgroundColor: animationsEnabled
                ? theme.accentHighlight + '33'
                : theme.controlBg + 'aa',
              color: animationsEnabled ? theme.accentHighlight : theme.textSecondary,
              border: `1px solid ${animationsEnabled ? theme.accentHighlight + '66' : theme.sidebarBorder}`,
            }}
            aria-label={animationsEnabled ? 'Disable animations' : 'Enable animations'}
            title={animationsEnabled ? 'Animations on' : 'Animations off'}
          >
            {animationsEnabled ? <Sparkles size={16} /> : <ZapOff size={16} />}
          </button>
        )}

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="ml-2 p-1.5 rounded-lg transition-all duration-300 active:scale-90"
          style={{
            backgroundColor: theme.controlBg + 'aa',
            color: theme.textPrimary,
            border: `1px solid ${theme.sidebarBorder}`,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg + 'aa')}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {mode === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
      </div>
    </div>
  );
});
