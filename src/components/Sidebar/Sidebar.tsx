'use client';

import { useState, useEffect } from 'react';
import type { Vector2D, Matrix2x2, Viewport, ComputedResult, NumericResult, RenderMode, Vector3D, Matrix3x3, ComputedResult3D } from '../../types/index';
import { VectorCard } from './VectorCard';
import { MatrixCard } from './MatrixCard';
import { VectorCard3D } from './VectorCard3D';
import { MatrixCard3D } from './MatrixCard3D';
import { OperationsPanel } from './OperationsPanel';
import { ZoomControls } from './ZoomControls';

interface SidebarProps {
  renderMode: RenderMode;
  onToggleRenderMode: () => void;
  // Mobile drawer control (only used on <lg screens)
  sidebarOpen?: boolean;
  onSidebarClose?: () => void;
  // 2D props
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
  // 3D props
  vectors3D: Vector3D[];
  matrices3D: Matrix3x3[];
  activeMatrixId3D: string | null;
  hoveredVectorId3D: string | null;
  computedResults3D: ComputedResult3D[];
  numericResults3D: NumericResult[];
  onAddVector3D: () => void;
  onDeleteVector3D: (id: string) => void;
  onUpdateVector3D: (id: string, x: number, y: number, z: number) => void;
  onAddMatrix3D: () => void;
  onDeleteMatrix3D: (id: string) => void;
  onUpdateMatrix3D: (id: string, m00: number, m01: number, m02: number, m10: number, m11: number, m12: number, m20: number, m21: number, m22: number) => void;
  onToggleMatrixActive3D: (id: string) => void;
  onAddOperation3D: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply3D: (v1Id: string, scalar: number) => void;
  onClearResult3D: (id: string) => void;
}

/** Shared inner content for both mobile drawer and desktop sidebar */
function SidebarContent(props: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'vectors' | 'matrices'>('vectors');

  const {
    renderMode, onToggleRenderMode,
    vectors, matrices, activeMatrixId, hoveredVectorId, computedResults, numericResults, viewport,
    onAddVector, onDeleteVector, onUpdateVector,
    onAddMatrix, onDeleteMatrix, onUpdateMatrix, onToggleMatrixActive,
    onAddOperation, onScalarMultiply, onClearResult,
    onZoomIn, onZoomOut, onResetViewport,
    vectors3D, matrices3D, activeMatrixId3D, hoveredVectorId3D, computedResults3D, numericResults3D,
    onAddVector3D, onDeleteVector3D, onUpdateVector3D,
    onAddMatrix3D, onDeleteMatrix3D, onUpdateMatrix3D, onToggleMatrixActive3D,
    onAddOperation3D, onScalarMultiply3D, onClearResult3D,
  } = props;

  const is3D = renderMode === '3d';

  return (
    <>
      {/* Mode toggle */}
      <div className="flex items-center justify-between px-3 pt-3 pb-1">
        <span className="text-xs font-semibold uppercase" style={{ color: '#888' }}>Mode</span>
        <button
          onClick={onToggleRenderMode}
          className="px-3 py-1 rounded text-xs font-bold transition-colors"
          style={{
            backgroundColor: is3D ? '#4ecdc4' : '#2a2a4a',
            color: is3D ? '#1a1a2e' : '#c8c8d8',
          }}
        >
          {is3D ? '3D' : '2D'}
        </button>
      </div>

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
            onClick={activeTab === 'vectors' ? (is3D ? onAddVector3D : onAddVector) : (is3D ? onAddMatrix3D : onAddMatrix)}
            className="w-full py-2 rounded text-xs font-medium transition-colors hover:bg-[#3a3a5a]"
            style={{ backgroundColor: '#2a2a4a', color: '#c8c8d8' }}
          >
            + Add {activeTab === 'vectors' ? 'Vector' : 'Matrix'}{is3D ? ' 3D' : ''}
          </button>
        </div>

        {/* Card list */}
        <div className="px-3 pb-2 flex flex-col gap-2">
          {activeTab === 'vectors' && !is3D && vectors.map((v) => (
            <VectorCard
              key={v.id}
              vector={v}
              onDelete={onDeleteVector}
              onUpdate={onUpdateVector}
              isHovered={hoveredVectorId === v.id}
            />
          ))}

          {activeTab === 'matrices' && !is3D && matrices.map((m) => (
            <MatrixCard
              key={m.id}
              matrix={m}
              onDelete={onDeleteMatrix}
              onUpdate={onUpdateMatrix}
              isActive={activeMatrixId === m.id}
              onToggleActive={onToggleMatrixActive}
            />
          ))}

          {activeTab === 'vectors' && is3D && vectors3D.map((v) => (
            <VectorCard3D
              key={v.id}
              vector={v}
              onDelete={onDeleteVector3D}
              onUpdate={onUpdateVector3D}
              isHovered={hoveredVectorId3D === v.id}
            />
          ))}

          {activeTab === 'matrices' && is3D && matrices3D.map((m) => (
            <MatrixCard3D
              key={m.id}
              matrix={m}
              onDelete={onDeleteMatrix3D}
              onUpdate={onUpdateMatrix3D}
              isActive={activeMatrixId3D === m.id}
              onToggleActive={onToggleMatrixActive3D}
            />
          ))}
        </div>
      </div>

      {/* Operations panel — always visible */}
      <OperationsPanel
        vectors={is3D ? vectors3D : vectors as any}
        computedResults={is3D ? computedResults3D : computedResults as any}
        numericResults={is3D ? numericResults3D : numericResults}
        onAddOperation={is3D ? onAddOperation3D : onAddOperation}
        onScalarMultiply={is3D ? onScalarMultiply3D : onScalarMultiply}
        onClearResult={is3D ? onClearResult3D : onClearResult}
        is3D={is3D}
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
    </>
  );
}

export function Sidebar({
  renderMode,
  onToggleRenderMode,
  sidebarOpen = false,
  onSidebarClose,
  // 2D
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
  // 3D
  vectors3D,
  matrices3D,
  activeMatrixId3D,
  hoveredVectorId3D,
  computedResults3D,
  numericResults3D,
  onAddVector3D,
  onDeleteVector3D,
  onUpdateVector3D,
  onAddMatrix3D,
  onDeleteMatrix3D,
  onUpdateMatrix3D,
  onToggleMatrixActive3D,
  onAddOperation3D,
  onScalarMultiply3D,
  onClearResult3D,
}: SidebarProps) {

  // Close on Escape key (mobile drawer)
  useEffect(() => {
    if (!sidebarOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onSidebarClose?.();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sidebarOpen, onSidebarClose]);

  const allProps = {
    renderMode, onToggleRenderMode, sidebarOpen, onSidebarClose,
    vectors, matrices, activeMatrixId, hoveredVectorId, computedResults, numericResults, viewport,
    onAddVector, onDeleteVector, onUpdateVector,
    onAddMatrix, onDeleteMatrix, onUpdateMatrix, onToggleMatrixActive,
    onAddOperation, onScalarMultiply, onClearResult,
    onZoomIn, onZoomOut, onResetViewport,
    vectors3D, matrices3D, activeMatrixId3D, hoveredVectorId3D, computedResults3D, numericResults3D,
    onAddVector3D, onDeleteVector3D, onUpdateVector3D,
    onAddMatrix3D, onDeleteMatrix3D, onUpdateMatrix3D, onToggleMatrixActive3D,
    onAddOperation3D, onScalarMultiply3D, onClearResult3D,
  };

  return (
    <>
      {/* Backdrop overlay — only visible on <lg when drawer is open */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onSidebarClose}
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer — off-canvas on xs/sm/md, slides in from left */}
      <div
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#1a1a2e] border-r border-[#2a2a4a] transition-transform duration-300 ease-in-out lg:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ width: '260px' }}
      >
        <SidebarContent {...allProps} />
      </div>

      {/* Desktop sidebar — always visible on ≥lg */}
      <div
        className="hidden lg:flex lg:flex-col bg-[#1a1a2e] border-r border-[#2a2a4a]"
        style={{ width: '260px', height: '100%', minWidth: '260px' }}
      >
        <SidebarContent {...allProps} />
      </div>
    </>
  );
}
