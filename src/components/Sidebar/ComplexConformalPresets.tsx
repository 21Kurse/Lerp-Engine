import React from 'react';
import { useTheme } from '../../lib/ThemeContext';

export type ComplexMappingType = 'none' | 'square' | 'exp' | 'invert';

interface ComplexConformalPresetsProps {
  complexMapping: ComplexMappingType;
  setComplexMapping: (mapping: ComplexMappingType) => void;
}

export function ComplexConformalPresets({
  complexMapping,
  setComplexMapping,
}: ComplexConformalPresetsProps) {
  const { theme } = useTheme();

  const mappings: { id: ComplexMappingType; label: string }[] = [
    { id: 'none', label: 'Identity (z)' },
    { id: 'square', label: 'Square (z²)' },
    { id: 'exp', label: 'Exponential (eᶻ)' },
    { id: 'invert', label: 'Inversion (1/z)' },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {mappings.map((m) => (
        <button
          key={m.id}
          onClick={() => setComplexMapping(m.id)}
          className="px-2 py-1.5 text-[10px] rounded border transition-colors"
          style={{
            backgroundColor:
              complexMapping === m.id ? theme.accentHighlight + '30' : theme.controlBg,
            borderColor: complexMapping === m.id ? theme.accentHighlight : theme.sidebarBorder,
            color: complexMapping === m.id ? theme.accentHighlight : theme.textSecondary,
          }}
          onMouseEnter={(e) => {
            if (complexMapping !== m.id) {
              e.currentTarget.style.borderColor = theme.textMuted;
              e.currentTarget.style.color = theme.textPrimary;
            }
          }}
          onMouseLeave={(e) => {
            if (complexMapping !== m.id) {
              e.currentTarget.style.borderColor = theme.sidebarBorder;
              e.currentTarget.style.color = theme.textSecondary;
            }
          }}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
