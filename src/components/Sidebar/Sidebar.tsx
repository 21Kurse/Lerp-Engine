'use client';

import { useState, useEffect } from 'react';
import { Eye, EyeOff, Box, Layers } from 'lucide-react';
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
  visualizerStates: Record<string, boolean>;
  onToggleVisualizer: (id: string) => void;
}

interface VisibilitySectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function VisibilitySection({ title, children, defaultOpen = false }: VisibilitySectionProps) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div
      className="mb-2 rounded-lg overflow-hidden"
      style={{ backgroundColor: theme.cardBg }}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 transition-colors"
        style={{ backgroundColor: isOpen ? theme.controlBg : 'transparent' }}
      >
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textPrimary }}>
          {title}
        </span>
        <span style={{ color: theme.textMuted }}>
          {isOpen ? '▼' : '▶'}
        </span>
      </button>
      {isOpen && <div className="px-3 pb-2 pt-1">{children}</div>}
    </div>
  );
}

/** Shared inner content for both mobile drawer and desktop sidebar */
function SidebarContent(props: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'vectors' | 'matrices'>('vectors');
  const { theme } = useTheme();

  const {
    renderMode, onToggleRenderMode,
    vectors, matrices, activeMatrixId, hoveredVectorId, computedResults, numericResults, viewport,
    onAddVector, onDeleteVector, onUpdateVector, onUpdateVectorColor,
    onAddMatrix, onDeleteMatrix, onUpdateMatrix, onToggleMatrixActive,
    onAddOperation, onScalarMultiply, onClearResult, onMatrixTransform,
    vectors3D, matrices3D, activeMatrixId3D, hoveredVectorId3D, computedResults3D, numericResults3D,
    onAddVector3D, onDeleteVector3D, onUpdateVector3D, onUpdateVectorColor3D,
    onAddMatrix3D, onDeleteMatrix3D, onUpdateMatrix3D, onToggleMatrixActive3D,
    onAddOperation3D, onScalarMultiply3D, onClearResult3D, onMatrixTransform3D,
    visualizerStates, onToggleVisualizer,
  } = props;

  const is3D = renderMode === '3d';

  // Geometric properties group
  const geometricItems = [
    { id: 'eigenvectors', label: 'Eigenvectors' },
    { id: 'determinant', label: 'Determinant Area' },
    { id: 'spanShading', label: 'Span Shading' },
    { id: 'kernelImage', label: 'Kernel & Image' },
  ];

  // Advanced operations group
  const advancedItems = [
    { id: 'svd', label: 'SVD Decomposition' },
    { id: 'gramSchmidt', label: 'Gram-Schmidt' },
    { id: 'leastSquares', label: 'Least Squares' },
    { id: 'gammaVectors', label: 'Gamma Vectors' },
    { id: 'projectionSnapper', label: 'Projection Snapper' },
  ];

  return (
    <>
      {/* Tab bar */}
      <div className="flex border-b" style={{ borderColor: theme.sidebarBorder }}>
        {(['vectors', 'matrices'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="flex-1 px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-all duration-200"
            style={{
              color: activeTab === tab ? theme.textPrimary : theme.textMuted,
              backgroundColor: activeTab === tab ? theme.tabActiveBg : 'transparent',
              borderBottomWidth: '2px',
              borderBottomColor: activeTab === tab ? theme.accentHighlight : 'transparent',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto flex flex-col">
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
            + Add {activeTab === 'vectors' ? 'Vector' : 'Matrix'} {is3D && '(3D)'}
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

        {/* Operations panel — always visible */}
        <OperationsPanel
          vectors={is3D ? vectors3D : (vectors as any)}
          matrices={is3D ? matrices3D : (matrices as any)}
          computedResults={is3D ? computedResults3D : computedResults as any}
          numericResults={is3D ? numericResults3D : numericResults}
          onAddOperation={is3D ? onAddOperation3D : onAddOperation}
          onScalarMultiply={is3D ? onScalarMultiply3D : onScalarMultiply}
          onClearResult={is3D ? onClearResult3D : onClearResult}
          onMatrixTransform={is3D ? onMatrixTransform3D : onMatrixTransform}
          is3D={is3D}
        />

        {/* Visibility toggles - Grouped */}
        <div className="px-3 py-2">
          <h3
            className="text-xs font-semibold uppercase tracking-wider mb-2"
            style={{ color: theme.textPrimary, opacity: 0.6 }}
          >
            Visibility
          </h3>

          {/* Group A: Geometric Properties */}
          <VisibilitySection title="Geometric Properties" defaultOpen={true}>
            {geometricItems.map(({ id, label }) => {
              const isActive = !!visualizerStates[id];
              return (
                <label
                  key={id}
                  className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors mb-1"
                  style={{ backgroundColor: isActive ? theme.controlBg + '40' : 'transparent' }}
                  onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = theme.controlBg + '30'; }}
                  onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'; }}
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
                        <path d="M2 5L4.5 7.5L8 3" stroke={theme.sidebarBg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <span className="text-xs" style={{ color: isActive ? theme.textPrimary : theme.textSecondary }}>
                    {isActive ? <Eye size={12} className="inline mr-1" /> : <EyeOff size={12} className="inline mr-1 opacity-50" />}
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
          </VisibilitySection>

          {/* Group B: Advanced Operations */}
          <VisibilitySection title="Advanced Operations" defaultOpen={false}>
            {advancedItems.map(({ id, label }) => {
              const isActive = !!visualizerStates[id];
              return (
                <label
                  key={id}
                  className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors mb-1"
                  style={{ backgroundColor: isActive ? theme.controlBg + '40' : 'transparent' }}
                  onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = theme.controlBg + '30'; }}
                  onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'; }}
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
                        <path d="M2 5L4.5 7.5L8 3" stroke={theme.sidebarBg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <span className="text-xs" style={{ color: isActive ? theme.textPrimary : theme.textSecondary }}>
                    {isActive ? <Eye size={12} className="inline mr-1" /> : <EyeOff size={12} className="inline mr-1 opacity-50" />}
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
          </VisibilitySection>
        </div>

       
          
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
  visualizerStates,
  onToggleVisualizer,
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
    vectors3D, matrices3D, activeMatrixId3D, hoveredVectorId3D, computedResults3D, numericResults3D,
    onAddVector3D, onDeleteVector3D, onUpdateVector3D, onUpdateVectorColor3D,
    onAddMatrix3D, onDeleteMatrix3D, onUpdateMatrix3D, onToggleMatrixActive3D,
    onAddOperation3D, onScalarMultiply3D, onClearResult3D, onMatrixTransform3D,
    visualizerStates, onToggleVisualizer,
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col pt-14 transition-transform duration-300 ease-in-out lg:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          width: '280px',
          backgroundColor: theme.sidebarBg,
          borderRight: `1px solid ${theme.sidebarBorder}`,
        }}
      >
        <SidebarContent {...allProps} />
      </div>

      {/* Desktop sidebar — always visible on ≥lg */}
      <div
        className="hidden lg:flex lg:flex-col pt-14"
        style={{
          width: '280px',
          height: '100%',
          minWidth: '280px',
          backgroundColor: theme.sidebarBg,
          borderRight: `1px solid ${theme.sidebarBorder}`,
        }}
      >
        <SidebarContent {...allProps} />
      </div>
    </>
  );
}
