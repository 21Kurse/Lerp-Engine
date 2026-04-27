'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, Box, Layers, Sigma } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

interface VisibilityItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface VisibilityAccordionProps {
  visualizerStates: Record<string, boolean>;
  onToggleVisualizer: (id: string) => void;
}

// Group A: Geometric Properties
const geometricItems: VisibilityItem[] = [
  { id: 'eigenvectors', label: 'Eigenvectors' },
  { id: 'determinant', label: 'Determinant Area' },
  { id: 'spanShading', label: 'Span Shading' },
  { id: 'kernelImage', label: 'Kernel & Image' },
];

// Group B: Advanced Operations
const advancedItems: VisibilityItem[] = [
  { id: 'svd', label: 'SVD Decomposition' },
  { id: 'gramSchmidt', label: 'Gram-Schmidt' },
  { id: 'leastSquares', label: 'Least Squares' },
  { id: 'gammaVectors', label: 'Gamma Vectors' },
  { id: 'projectionSnapper', label: 'Projection Snapper' },
];

interface AccordionSectionProps {
  title: string;
  items: VisibilityItem[];
  visualizerStates: Record<string, boolean>;
  onToggleVisualizer: (id: string) => void;
  defaultOpen?: boolean;
  icon: React.ReactNode;
}

function AccordionSection({
  title,
  items,
  visualizerStates,
  onToggleVisualizer,
  defaultOpen = false,
  icon,
}: AccordionSectionProps) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const activeCount = items.filter(item => visualizerStates[item.id]).length;

  return (
    <div
      className="mb-2 rounded-lg overflow-hidden"
      style={{ backgroundColor: theme.cardBg }}
    >
      {/* Section header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 transition-colors"
        style={{
          backgroundColor: isOpen ? theme.controlBg : 'transparent',
        }}
        onMouseEnter={(e) => {
          if (!isOpen) e.currentTarget.style.backgroundColor = theme.controlBg + '80';
        }}
        onMouseLeave={(e) => {
          if (!isOpen) e.currentTarget.style.backgroundColor = 'transparent';
        }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: theme.textMuted }}>
            {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: theme.textPrimary }}
          >
            {icon}
            {title}
          </span>
          {activeCount > 0 && (
            <span
              className="text-xs rounded-full px-1.5 py-0.5"
              style={{
                backgroundColor: theme.accentHighlight,
                color: theme.sidebarBg,
                fontSize: '0.6rem',
              }}
            >
              {activeCount}
            </span>
          )}
        </div>
      </button>

      {/* Section content */}
      {isOpen && (
        <div className="px-3 pb-2 pt-1 flex flex-col gap-1">
          {items.map(({ id, label }) => {
            const isActive = !!visualizerStates[id];
            return (
              <label
                key={id}
                className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors"
                style={{
                  backgroundColor: isActive ? theme.controlBg + '40' : 'transparent',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = theme.controlBg + '30';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div
                  className="flex items-center justify-center w-4 h-4 rounded border transition-colors flex-shrink-0"
                  style={{
                    borderColor: isActive ? theme.accentHighlight : theme.textMuted,
                    backgroundColor: isActive ? theme.accentHighlight : 'transparent',
                  }}
                >
                  {isActive && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path
                        d="M2 5L4.5 7.5L8 3"
                        stroke={theme.sidebarBg}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
                <span
                  className="text-xs flex-1"
                  style={{
                    color: isActive ? theme.textPrimary : theme.textSecondary,
                  }}
                >
                  {isActive ? (
                    <Eye size={12} className="inline mr-1" />
                  ) : (
                    <EyeOff size={12} className="inline mr-1 opacity-50" />
                  )}
                  {label}
                </span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={() => onToggleVisualizer(id)}
                  className="sr-only"
                />
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function VisibilityAccordion({
  visualizerStates,
  onToggleVisualizer,
}: VisibilityAccordionProps) {
  const { theme } = useTheme();

  return (
    <div className="px-3">
      <h3
        className="text-xs font-semibold uppercase tracking-wider mb-2 mt-2"
        style={{ color: theme.textPrimary, opacity: 0.6 }}
      >
        Visibility
      </h3>

      {/* Group A: Geometric Properties */}
      <AccordionSection
        title="Geometric Properties"
        items={geometricItems}
        visualizerStates={visualizerStates}
        onToggleVisualizer={onToggleVisualizer}
        defaultOpen={true}
        icon={<Box size={12} className="mr-1" />}
      />

      {/* Group B: Advanced Operations */}
      <AccordionSection
        title="Advanced Operations"
        items={advancedItems}
        visualizerStates={visualizerStates}
        onToggleVisualizer={onToggleVisualizer}
        defaultOpen={false}
        icon={<Layers size={12} className="mr-1" />}
      />
    </div>
  );
}
