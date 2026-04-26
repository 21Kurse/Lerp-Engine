'use client';

import { useState, useEffect } from 'react';
import { Sun, Moon, Eye, EyeOff } from 'lucide-react';
import type { Vector2D, Matrix2x2, Viewport, ComputedResult, NumericResult, RenderMode, Vector3D, Matrix3x3, ComputedResult3D } from '../../types/index';
import { VectorCard } from './VectorCard';
import { MatrixCard } from './MatrixCard';
import { VectorCard3D } from './VectorCard3D';
import { MatrixCard3D } from './MatrixCard3D';
import { OperationsPanel } from './OperationsPanel';
import { ZoomControls } from './ZoomControls';
import { useTheme } from '../../lib/ThemeContext';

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
  onUpdateVectorColor: (id: string, color: string) => void;
  onAddMatrix: () => void;
  onDeleteMatrix: (id: string) => void;
  onUpdateMatrix: (id: string, a: number, b: number, c: number, d: number) => void;
  onToggleMatrixActive: (id: string) => void;
  onAddOperation: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply: (v1Id: string, scalar: number) => void;
  onClearResult: (id: string) => void;
  onMatrixTransform: (matrixId: string, vectorId: string) => void;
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
  onUpdateVectorColor3D: (id: string, color: string) => void;
  onAddMatrix3D: () => void;
  onDeleteMatrix3D: (id: string) => void;
  onUpdateMatrix3D: (id: string, m00: number, m01: number, m02: number, m10: number, m11: number, m12: number, m20: number, m21: number, m22: number) => void;
  onToggleMatrixActive3D: (id: string) => void;
  onAddOperation3D: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply3D: (v1Id: string, scalar: number) => void;
  onClearResult3D: (id: string) => void;
  onMatrixTransform3D: (matrixId: string, vectorId: string) => void;
  // Visibility toggles
  showEigenvectors: boolean;
  showGammaVectors: boolean;
  onToggleEigenvectors: () => void;
  onToggleGammaVectors: () => void;
}

/** Shared inner content for both mobile drawer and desktop sidebar */
function SidebarContent(props: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'vectors' | 'matrices'>('vectors');
  const { mode, theme, toggleTheme } = useTheme();

  const {
    renderMode, onToggleRenderMode,
    vectors, matrices, activeMatrixId, hoveredVectorId, computedResults, numericResults, viewport,
    onAddVector, onDeleteVector, onUpdateVector, onUpdateVectorColor,
    onAddMatrix, onDeleteMatrix, onUpdateMatrix, onToggleMatrixActive,
    onAddOperation, onScalarMultiply, onClearResult, onMatrixTransform,
    onZoomIn, onZoomOut, onResetViewport,
    vectors3D, matrices3D, activeMatrixId3D, hoveredVectorId3D, computedResults3D, numericResults3D,
    onAddVector3D, onDeleteVector3D, onUpdateVector3D, onUpdateVectorColor3D,
    onAddMatrix3D, onDeleteMatrix3D, onUpdateMatrix3D, onToggleMatrixActive3D,
    onAddOperation3D, onScalarMultiply3D, onClearResult3D, onMatrixTransform3D,
    showEigenvectors, showGammaVectors, onToggleEigenvectors, onToggleGammaVectors,
  } = props;

  const is3D = renderMode === '3d';

  return (
    <>
      {/* Mode toggle */}
      <div className="flex items-center justify-between px-3 pt-3 pb-1">
        <span className="text-xs font-semibold uppercase" style={{ color: theme.textSecondary }}>Mode</span>
        <button
          onClick={onToggleRenderMode}
          className="px-3 py-1 rounded text-xs font-bold transition-colors"
          style={{
            backgroundColor: is3D ? theme.accentHighlight : theme.controlBg,
            color: is3D ? theme.sidebarBg : theme.textPrimary,
          }}
        >
          {is3D ? '3D' : '2D'}
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex" style={{ borderBottom: `1px solid ${theme.sidebarBorder}` }}>
        {(['vectors', 'matrices'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="flex-1 px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-all duration-200"
            style={{
              color: activeTab === tab ? theme.textPrimary : theme.textMuted,
              backgroundColor: activeTab === tab ? theme.tabActiveBg : 'transparent',
              borderBottomColor: activeTab === tab ? theme.accentHighlight : 'transparent',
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
            className="w-full py-2 rounded text-xs font-medium transition-colors"
            style={{
              backgroundColor: theme.controlBg,
              color: theme.textPrimary,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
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
              onUpdateColor={onUpdateVectorColor}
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
              onUpdateColor={onUpdateVectorColor3D}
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
        matrices={is3D ? matrices3D : matrices as any}
        computedResults={is3D ? computedResults3D : computedResults as any}
        numericResults={is3D ? numericResults3D : numericResults}
        onAddOperation={is3D ? onAddOperation3D : onAddOperation}
        onScalarMultiply={is3D ? onScalarMultiply3D : onScalarMultiply}
        onClearResult={is3D ? onClearResult3D : onClearResult}
        onMatrixTransform={is3D ? onMatrixTransform3D : onMatrixTransform}
        is3D={is3D}
      />

      {/* Divider */}
      <hr style={{ borderColor: theme.sidebarBorder, margin: '0' }} className="mx-3" />

      {/* Visibility toggles */}
      <div className="px-3 py-2">
        <h3
          className="text-xs font-semibold uppercase tracking-wider mb-2"
          style={{ color: theme.textPrimary, opacity: 0.6 }}
        >
          Visibility
        </h3>
        <div className="flex flex-col gap-1.5">
          {/* Eigenvectors toggle */}
          <label
            className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors"
            style={{ backgroundColor: showEigenvectors ? theme.controlBg : 'transparent' }}
            onMouseEnter={(e) => { if (!showEigenvectors) e.currentTarget.style.backgroundColor = theme.controlBg + '80'; }}
            onMouseLeave={(e) => { if (!showEigenvectors) e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <div
              className="flex items-center justify-center w-4 h-4 rounded border transition-colors"
              style={{
                borderColor: showEigenvectors ? theme.accentHighlight : theme.textMuted,
                backgroundColor: showEigenvectors ? theme.accentHighlight : 'transparent',
              }}
            >
              {showEigenvectors && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5L4.5 7.5L8 3" stroke={theme.sidebarBg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span className="text-xs" style={{ color: theme.textPrimary }}>
              {showEigenvectors ? <Eye size={12} className="inline mr-1" /> : <EyeOff size={12} className="inline mr-1 opacity-50" />}
              Eigenvectors
            </span>
            <input
              type="checkbox"
              checked={showEigenvectors}
              onChange={onToggleEigenvectors}
              className="sr-only"
            />
          </label>

          {/* Gamma Vectors toggle */}
          <label
            className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors"
            style={{ backgroundColor: showGammaVectors ? theme.controlBg : 'transparent' }}
            onMouseEnter={(e) => { if (!showGammaVectors) e.currentTarget.style.backgroundColor = theme.controlBg + '80'; }}
            onMouseLeave={(e) => { if (!showGammaVectors) e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <div
              className="flex items-center justify-center w-4 h-4 rounded border transition-colors"
              style={{
                borderColor: showGammaVectors ? theme.accentHighlight : theme.textMuted,
                backgroundColor: showGammaVectors ? theme.accentHighlight : 'transparent',
              }}
            >
              {showGammaVectors && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5L4.5 7.5L8 3" stroke={theme.sidebarBg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span className="text-xs" style={{ color: theme.textPrimary }}>
              {showGammaVectors ? <Eye size={12} className="inline mr-1" /> : <EyeOff size={12} className="inline mr-1 opacity-50" />}
              Gamma Vectors
            </span>
            <input
              type="checkbox"
              checked={showGammaVectors}
              onChange={onToggleGammaVectors}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Divider */}
      <hr style={{ borderColor: theme.sidebarBorder, margin: '0' }} className="mx-3" />

      {/* Zoom controls — pinned to bottom */}
      <div className="p-3">
        <ZoomControls
          scale={viewport.scale}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onReset={onResetViewport}
        />
      </div>

      {/* Theme toggle button */}
      <div className="px-3 pb-3">
        <button
          onClick={toggleTheme}
          className="w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300"
          style={{
            backgroundColor: theme.controlBg,
            color: theme.textPrimary,
            border: `1px solid ${theme.sidebarBorder}`,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.controlHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.controlBg)}
        >
          {mode === 'light' ? <Moon size={14} /> : <Sun size={14} />}
          {mode === 'light' ? 'Switch to Dark' : 'Switch to Light'}
        </button>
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
  onUpdateVectorColor,
  onAddMatrix,
  onDeleteMatrix,
  onUpdateMatrix,
  onToggleMatrixActive,
  onAddOperation,
  onScalarMultiply,
  onClearResult,
  onMatrixTransform,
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
  onUpdateVectorColor3D,
  onAddMatrix3D,
  onDeleteMatrix3D,
  onUpdateMatrix3D,
  onToggleMatrixActive3D,
  onAddOperation3D,
  onScalarMultiply3D,
  onClearResult3D,
  onMatrixTransform3D,
  // Visibility
  showEigenvectors,
  showGammaVectors,
  onToggleEigenvectors,
  onToggleGammaVectors,
}: SidebarProps) {
  const { theme } = useTheme();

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
    onAddVector, onDeleteVector, onUpdateVector, onUpdateVectorColor,
    onAddMatrix, onDeleteMatrix, onUpdateMatrix, onToggleMatrixActive,
    onAddOperation, onScalarMultiply, onClearResult, onMatrixTransform,
    onZoomIn, onZoomOut, onResetViewport,
    vectors3D, matrices3D, activeMatrixId3D, hoveredVectorId3D, computedResults3D, numericResults3D,
    onAddVector3D, onDeleteVector3D, onUpdateVector3D, onUpdateVectorColor3D,
    onAddMatrix3D, onDeleteMatrix3D, onUpdateMatrix3D, onToggleMatrixActive3D,
    onAddOperation3D, onScalarMultiply3D, onClearResult3D, onMatrixTransform3D,
    showEigenvectors, showGammaVectors, onToggleEigenvectors, onToggleGammaVectors,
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-transform duration-300 ease-in-out lg:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          width: '260px',
          backgroundColor: theme.sidebarBg,
          borderRight: `1px solid ${theme.sidebarBorder}`,
        }}
      >
        <SidebarContent {...allProps} />
      </div>

      {/* Desktop sidebar — always visible on ≥lg */}
      <div
        className="hidden lg:flex lg:flex-col"
        style={{
          width: '260px',
          height: '100%',
          minWidth: '260px',
          backgroundColor: theme.sidebarBg,
          borderRight: `1px solid ${theme.sidebarBorder}`,
        }}
      >
        <SidebarContent {...allProps} />
      </div>
    </>
  );
}
