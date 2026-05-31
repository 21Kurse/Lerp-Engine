import React from 'react';
import { Network } from 'lucide-react';

export type ComplexMappingType = 'none' | 'square' | 'exp' | 'invert';

interface ComplexConformalPresetsProps {
  complexMapping: ComplexMappingType;
  setComplexMapping: (mapping: ComplexMappingType) => void;
}

export function ComplexConformalPresets({
  complexMapping,
  setComplexMapping,
}: ComplexConformalPresetsProps) {
  const mappings: { id: ComplexMappingType; label: string }[] = [
    { id: 'none', label: 'Identity (z)' },
    { id: 'square', label: 'Square (z²)' },
    { id: 'exp', label: 'Exponential (eᶻ)' },
    { id: 'invert', label: 'Inversion (1/z)' },
  ];

  return (
    <div className="bg-[#1e1e1e] border border-[#333] rounded-xl overflow-hidden mb-4">
      <div className="flex items-center gap-2 px-4 py-3 bg-[#252525] border-b border-[#333]">
        <Network size={16} className="text-[#a78bfa]" />
        <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
          Conformal Mapping
        </h3>
      </div>
      <div className="p-3">
        <div className="grid grid-cols-2 gap-2">
          {mappings.map((m) => (
            <button
              key={m.id}
              onClick={() => setComplexMapping(m.id)}
              className={`px-3 py-2 text-xs rounded border transition-colors ${
                complexMapping === m.id
                  ? 'bg-[#3b2d59] border-[#a78bfa] text-[#d8b4fe]'
                  : 'bg-[#2a2a2a] border-[#444] text-gray-400 hover:border-[#666] hover:text-gray-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
