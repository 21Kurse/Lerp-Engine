import { useState } from 'react';
import type { Vector2D, Matrix2x2, Viewport, ComputedResult, NumericResult } from '../../types/index';
import { VectorCard } from './VectorCard';
import { MatrixCard } from './MatrixCard';
import { OperationsPanel } from './OperationsPanel';
import { ZoomControls } from './ZoomControls';

interface SidebarProps {
  vectors: Vector2D[];
  matrices: Matrix2x2[];
  activeMatrixId: string | null;
  hoveredVectorId: string | null;
  computedResults: ComputedResult[];
  numericResults: NumericResult[];
  viewport: Viewport;
  onAddVector: () => void;
  onDeleteVector: (id: string) => void;
  onUpdateVector: (id: string, x: number, y: number) => void;
  onAddMatrix: () => void;
  onDeleteMatrix: (id: string) => void;
  onUpdateMatrix: (id: string, a: number, b: number, c: number, d: number) => void;
  onToggleMatrixActive: (id: string) => void;
  onAddOperation: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply: (v1Id: string, scalar: number) => void;
  onClearResult: (id: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetViewport: () => void;
}

export function Sidebar({
  vectors,
  matrices,
  activeMatrixId,
  hoveredVectorId,
  computedResults,
  numericResults,
  viewport,
  onAddVector,
  onDeleteVector,
  onUpdateVector,
  onAddMatrix,
  onDeleteMatrix,
  onUpdateMatrix,
  onToggleMatrixActive,
  onAddOperation,
  onScalarMultiply,
  onClearResult,
  onZoomIn,
  onZoomOut,
  onResetViewport,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'vectors' | 'matrices'>('vectors');

  return (
    <div
      className="flex flex-col bg-[#1a1a2e] border-r border-[#2a2a4a]"
      style={{ width: '260px', height: '100%', minWidth: '260px' }}
    >
      {/* Tab bar */}
      <div className="flex" style={{ borderBottom: '1px solid #2a2a4a' }}>
        {(['vectors', 'matrices'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="flex-1 px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-all duration-200"
            style={{
              color: activeTab === tab ? '#c8c8d8' : '#666',
              backgroundColor: activeTab === tab ? '#252545' : 'transparent',
              borderBottomColor: activeTab === tab ? '#4ecdc4' : 'transparent',
              borderBottomWidth: '2px',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto">
        {/* Add button */}
        <div className="p-3">
          <button
            onClick={activeTab === 'vectors' ? onAddVector : onAddMatrix}
            className="w-full py-2 rounded text-xs font-medium transition-colors hover:bg-[#3a3a5a]"
            style={{ backgroundColor: '#2a2a4a', color: '#c8c8d8' }}
          >
            + Add {activeTab === 'vectors' ? 'Vector' : 'Matrix'}
          </button>
        </div>

        {/* Card list */}
        <div className="px-3 pb-2 flex flex-col gap-2">
          {activeTab === 'vectors' && vectors.map((v) => (
            <VectorCard
              key={v.id}
              vector={v}
              onDelete={onDeleteVector}
              onUpdate={onUpdateVector}
              isHovered={hoveredVectorId === v.id}
            />
          ))}

          {activeTab === 'matrices' && matrices.map((m) => (
            <MatrixCard
              key={m.id}
              matrix={m}
              onDelete={onDeleteMatrix}
              onUpdate={onUpdateMatrix}
              isActive={activeMatrixId === m.id}
              onToggleActive={onToggleMatrixActive}
            />
          ))}
        </div>
      </div>

      {/* Operations panel — always visible */}
      <OperationsPanel
        vectors={vectors}
        computedResults={computedResults}
        numericResults={numericResults}
        onAddOperation={onAddOperation}
        onScalarMultiply={onScalarMultiply}
        onClearResult={onClearResult}
      />

      {/* Divider */}
      <hr style={{ borderColor: '#2a2a4a', margin: '0' }} className="mx-3" />

      {/* Zoom controls — pinned to bottom */}
      <div className="p-3">
        <ZoomControls
          scale={viewport.scale}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onReset={onResetViewport}
        />
      </div>
    </div>
  );
}
