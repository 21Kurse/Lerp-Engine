'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useTheme } from '../lib/ThemeContext';

interface PerformanceWarningProps {
  visualizerId: string;
  visualizerLabel: string;
  warning: string;
  onConfirm: () => void;
  onCancel: () => void;
}

interface DangerModeState {
  accepted: string[];
  dismissed: string[];
}

const DANGER_MODE_KEY = 'visualizer-danger-mode';

export function PerformanceWarning({
  visualizerId,
  visualizerLabel,
  warning,
  onConfirm,
  onCancel,
}: PerformanceWarningProps) {
  const { theme } = useTheme();
  const [showAlways, setShowAlways] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(DANGER_MODE_KEY);
    const acceptedList = stored ? (JSON.parse(stored) as DangerModeState).accepted : [];
    // If user previously accepted for this visualizer, auto-confirm
    if (acceptedList.includes(visualizerId)) {
      onConfirm();
    }
  }, [visualizerId, onConfirm]);

  const handleConfirm = (remember: boolean) => {
    if (remember) {
      const stored = localStorage.getItem(DANGER_MODE_KEY);
      const state: DangerModeState = stored
        ? JSON.parse(stored)
        : { accepted: [], dismissed: [] };
      if (!state.accepted.includes(visualizerId)) {
        state.accepted.push(visualizerId);
        localStorage.setItem(DANGER_MODE_KEY, JSON.stringify(state));
      }
    }
    onConfirm();
  };

  const handleDismiss = (remember: boolean) => {
    if (remember) {
      const stored = localStorage.getItem(DANGER_MODE_KEY);
      const state: DangerModeState = stored
        ? JSON.parse(stored)
        : { accepted: [], dismissed: [] };
      if (!state.dismissed.includes(visualizerId)) {
        state.dismissed.push(visualizerId);
        localStorage.setItem(DANGER_MODE_KEY, JSON.stringify(state));
      }
    }
    onCancel();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={() => handleDismiss(false)}
    >
      <div
        className="max-w-md w-full mx-4 rounded-lg shadow-2xl overflow-hidden"
        style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.sidebarBorder}` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{
            backgroundColor: theme.accentHighlight + '15',
            borderBottom: `1px solid ${theme.sidebarBorder}`,
          }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle
              size={20}
              style={{ color: theme.accentHighlight }}
              className="text-yellow-500"
            />
            <h3
              className="font-semibold text-sm"
              style={{ color: theme.textPrimary }}
            >
              Performance Warning
            </h3>
          </div>
          <button
            onClick={() => handleDismiss(false)}
            className="p-1 rounded hover:bg-black/10 transition-colors"
          >
            <X size={16} style={{ color: theme.textSecondary }} />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-4">
          <p className="text-sm mb-3" style={{ color: theme.textPrimary }}>
            You are enabling <strong>{visualizerLabel}</strong> in 3D mode.
          </p>

          <div
            className="p-3 rounded mb-4 text-xs"
            style={{
              backgroundColor: theme.controlBg + '50',
              border: `1px solid ${theme.accentHighlight}40`,
              color: theme.textPrimary,
            }}
          >
            <strong>Warning:</strong> {warning}
          </div>

          <div className="space-y-2 text-xs" style={{ color: theme.textSecondary }}>
            <p>
              <strong style={{ color: theme.textPrimary }}>What causes lag:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Transparent surfaces require depth sorting</li>
              <li>Alpha blending increases GPU load</li>
              <li>Complex geometry (more triangles to render)</li>
            </ul>
          </div>
        </div>

        {/* Actions */}
        <div
          className="px-4 py-3 flex flex-col gap-3"
          style={{
            borderTop: `1px solid ${theme.sidebarBorder}`,
            backgroundColor: theme.controlBg + '30',
          }}
        >
          <div className="flex gap-2">
            <button
              onClick={() => handleConfirm(false)}
              className="flex-1 px-4 py-2 rounded text-xs font-medium transition-colors"
              style={{
                backgroundColor: theme.accentHighlight,
                color: theme.sidebarBg,
              }}
            >
              Enable Anyway
            </button>
            <button
              onClick={() => handleDismiss(false)}
              className="flex-1 px-4 py-2 rounded text-xs font-medium transition-colors"
              style={{
                backgroundColor: theme.controlBg,
                color: theme.textPrimary,
              }}
            >
              Cancel
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={showAlways}
              onChange={(e) => setShowAlways(e.target.checked)}
              className="rounded"
            />
            <span style={{ color: theme.textSecondary }}>
              {showAlways ? "Don't show again" : "Remember my choice"}
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook to manage danger mode state for visualizers
 */
export function useDangerMode() {
  const [accepted, setAccepted] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(DANGER_MODE_KEY);
    if (stored) {
      const state: DangerModeState = JSON.parse(stored);
      setAccepted(state.accepted || []);
      setDismissed(state.dismissed || []);
    }
  }, []);

  const isAccepted = (id: string) => accepted.includes(id);
  const isDismissed = (id: string) => dismissed.includes(id);

  return { accepted, dismissed, isAccepted, isDismissed };
}
