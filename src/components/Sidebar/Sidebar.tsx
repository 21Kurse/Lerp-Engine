'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Eye,
  EyeOff,
  Box,
  Layers,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Network,
  X,
} from 'lucide-react';
import type {
  Vector2D,
  Matrix2x2,
  Viewport,
  ComputedResult,
  NumericResult,
  RenderMode,
  Vector3D,
  Matrix3x3,
  ComputedResult3D,
  VectorLockProperty,
  VectorLocks,
} from '../../types/index';
import { VectorCard } from './VectorCard';
import { MatrixCard } from './MatrixCard';
import { VectorCard3D } from './VectorCard3D';
import { MatrixCard3D } from './MatrixCard3D';
import { OperationsPanel } from './OperationsPanel';
import { ZoomControls } from './ZoomControls';
import { ComplexConformalPresets, ComplexMappingType } from './ComplexConformalPresets';
import { useTheme } from '../../lib/ThemeContext';
import { needsPerformanceWarning } from '../../lib/renderer/performance';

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
  onAddVectorWithCoords?: (x: number, y: number) => void;
  onDeleteVector: (id: string) => void;
  onUpdateVector: (id: string, x: number, y: number) => void;
  onUpdateVectorColor: (id: string, color: string) => void;
  onToggleVectorVisibility: (id: string) => void;
  vectorLocks: VectorLocks;
  onToggleVectorLock: (vectorId: string, prop: VectorLockProperty) => void;
  onAddMatrix: () => void;
  onDeleteMatrix: (id: string) => void;
  onUpdateMatrix: (id: string, a: number, b: number, c: number, d: number) => void;
  onToggleMatrixActive: (id: string) => void;
  onAddOperation: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply: (v1Id: string, scalar: number) => void;
  onClearResult: (id: string) => void;
  onMatrixTransform: (matrixId: string, vectorId: string) => void;
  onPromoteToVector?: (result: ComputedResult) => void;

  // 3D props
  vectors3D: Vector3D[];
  matrices3D: Matrix3x3[];
  activeMatrixId3D: string | null;
  hoveredVectorId3D: string | null;
  computedResults3D: ComputedResult3D[];
  numericResults3D: NumericResult[];
  onAddVector3D: () => void;
  onAddVectorWithCoords3D?: (x: number, y: number, z: number) => void;
  onDeleteVector3D: (id: string) => void;
  onUpdateVector3D: (id: string, x: number, y: number, z: number) => void;
  onUpdateVectorColor3D: (id: string, color: string) => void;
  onToggleVectorVisibility3D: (id: string) => void;

  onAddMatrix3D: () => void;
  onDeleteMatrix3D: (id: string) => void;
  onUpdateMatrix3D: (
    id: string,
    m00: number,
    m01: number,
    m02: number,
    m10: number,
    m11: number,
    m12: number,
    m20: number,
    m21: number,
    m22: number
  ) => void;
  onToggleMatrixActive3D: (id: string) => void;
  onAddOperation3D: (op: 'add' | 'sub' | 'dot' | 'cross', v1Id: string, v2Id: string) => void;
  onScalarMultiply3D: (v1Id: string, scalar: number) => void;
  onClearResult3D: (id: string) => void;
  onMatrixTransform3D: (matrixId: string, vectorId: string) => void;
  onPromoteToVector3D?: (result: ComputedResult3D) => void;
  // Visibility toggles
  visualizerStates: Record<string, boolean>;
  onToggleVisualizer: (id: string) => void;
  visualizerArgs?: Record<string, string[]>;
  setVisualizerArgs?: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  complexMapping: ComplexMappingType;
  setComplexMapping: (mapping: ComplexMappingType) => void;
}

interface VisualizerArgsEditorProps {
  visualizerId: string;
  vectors: Vector2D[] | Vector3D[];
  visualizerArgs?: Record<string, string[]>;
  setVisualizerArgs?: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  theme: any;
}

function VisualizerArgsEditor({
  visualizerId,
  vectors,
  visualizerArgs,
  setVisualizerArgs,
  theme,
}: VisualizerArgsEditorProps) {
  if (!setVisualizerArgs || vectors.length === 0) return null;

  const args = visualizerArgs?.[visualizerId] || [];

  const updateArg = (index: number, val: string) => {
    setVisualizerArgs((prev) => {
      const newArgs = [...(prev[visualizerId] || [])];
      newArgs[index] = val;
      return { ...prev, [visualizerId]: newArgs };
    });
  };

  const toggleArg = (val: string) => {
    setVisualizerArgs((prev) => {
      const current = prev[visualizerId] || [];
      const newArgs = current.includes(val)
        ? current.filter((id) => id !== val)
        : [...current, val];
      return { ...prev, [visualizerId]: newArgs };
    });
  };

  if (visualizerId === 'spanShading') {
    // Multi-toggle like least squares — default all if empty
    const currentArgs = args.length > 0 ? args : vectors.map((v) => v.id);
    return (
      <div className="flex flex-col gap-1 mt-1 mb-2 pl-6 pr-2">
        <span style={{ color: theme.textSecondary }} className="text-[10px] uppercase">
          Vectors:
        </span>
        <div className="flex flex-wrap gap-1">
          {vectors.map((v) => {
            const isSelected = currentArgs.includes(v.id);
            return (
              <button
                key={v.id}
                onClick={() => toggleArg(v.id)}
                className="px-1.5 py-0.5 rounded text-[10px] transition-colors"
                style={{
                  backgroundColor: isSelected ? v.color + '40' : theme.controlBg,
                  color: isSelected ? v.color : theme.textSecondary,
                  border: `1px solid ${isSelected ? v.color : 'transparent'}`,
                }}
              >
                {v.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (visualizerId === 'projectionSnapper') {
    const v1 = args[0] || vectors[0]?.id;
    const v2 = args[1] || vectors[1]?.id || vectors[0]?.id;

    return (
      <div className="flex flex-col gap-1 mt-1 mb-2 pl-6 pr-2">
        <div className="flex items-center gap-2 text-xs">
          <span style={{ color: theme.textSecondary }}>Project</span>
          <select
            value={v1}
            onChange={(e) => updateArg(0, e.target.value)}
            className="flex-1 px-1 py-0.5 rounded outline-none cursor-pointer"
            style={{ backgroundColor: theme.inputBg, color: theme.inputText }}
          >
            {vectors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <span style={{ color: theme.textSecondary }}>onto</span>
          <select
            value={v2}
            onChange={(e) => updateArg(1, e.target.value)}
            className="flex-1 px-1 py-0.5 rounded outline-none cursor-pointer"
            style={{ backgroundColor: theme.inputBg, color: theme.inputText }}
          >
            {vectors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  if (visualizerId === 'gramSchmidt') {
    // Default to first two if empty
    const currentArgs = args.length > 0 ? args : vectors.slice(0, 2).map((v) => v.id);

    return (
      <div className="flex flex-col gap-1 mt-1 mb-2 pl-6 pr-2">
        <span style={{ color: theme.textSecondary }} className="text-[10px] uppercase">
          Sequence:
        </span>
        {currentArgs.map((argId, i) => (
          <div key={i} className="flex items-center gap-1">
            <span style={{ color: theme.textSecondary, width: '14px' }} className="text-xs">
              {i + 1}.
            </span>
            <select
              value={argId}
              onChange={(e) => {
                setVisualizerArgs((prev) => {
                  const newArgs = [...currentArgs];
                  newArgs[i] = e.target.value;
                  return { ...prev, [visualizerId]: newArgs };
                });
              }}
              className="flex-1 px-1 py-0.5 rounded text-xs outline-none cursor-pointer"
              style={{ backgroundColor: theme.inputBg, color: theme.inputText }}
            >
              {vectors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            {currentArgs.length > 1 && (
              <button
                onClick={() => {
                  setVisualizerArgs((prev) => ({
                    ...prev,
                    [visualizerId]: currentArgs.filter((_, idx) => idx !== i),
                  }));
                }}
                className="text-red-400 hover:text-red-300 px-1 text-xs"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {currentArgs.length < vectors.length && (
          <button
            onClick={() => {
              const nextId = vectors.find((v) => !currentArgs.includes(v.id))?.id || vectors[0].id;
              setVisualizerArgs((prev) => ({
                ...prev,
                [visualizerId]: [...currentArgs, nextId],
              }));
            }}
            className="text-[10px] text-left mt-1 hover:underline w-fit"
            style={{ color: theme.accentHighlight }}
          >
            + Add Vector
          </button>
        )}
      </div>
    );
  }

  if (visualizerId === 'leastSquares') {
    // Default all if empty
    const currentArgs = args.length > 0 ? args : vectors.map((v) => v.id);
    return (
      <div className="flex flex-col gap-1 mt-1 mb-2 pl-6 pr-2">
        <span style={{ color: theme.textSecondary }} className="text-[10px] uppercase">
          Data Points:
        </span>
        <div className="flex flex-wrap gap-1">
          {vectors.map((v) => {
            const isSelected = currentArgs.includes(v.id);
            return (
              <button
                key={v.id}
                onClick={() => toggleArg(v.id)}
                className="px-1.5 py-0.5 rounded text-[10px] transition-colors"
                style={{
                  backgroundColor: isSelected ? v.color + '40' : theme.controlBg,
                  color: isSelected ? v.color : theme.textSecondary,
                  border: `1px solid ${isSelected ? v.color : 'transparent'}`,
                }}
              >
                {v.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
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
    <div className="rounded-lg overflow-hidden" style={{ backgroundColor: theme.cardBg }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 transition-colors"
        style={{ backgroundColor: isOpen ? theme.controlBg : 'transparent' }}
      >
        <span
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: theme.textPrimary }}
        >
          {title}
        </span>
        <span style={{ color: theme.textMuted }}>{isOpen ? '▼' : '▶'}</span>
      </button>
      <div className="px-3 pb-2 pt-1" style={{ display: isOpen ? 'block' : 'none' }}>
        {children}
      </div>
    </div>
  );
}

/** Shared inner content for both mobile drawer and desktop sidebar */
function SidebarContent(props: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'vectors' | 'matrices'>('vectors');
  const [collapsedCardIds, setCollapsedCardIds] = useState<Set<string>>(new Set());
  const { theme } = useTheme();

  const {
    renderMode,
    onToggleRenderMode,
    vectors,
    matrices,
    activeMatrixId,
    hoveredVectorId,
    computedResults,
    numericResults,
    viewport,
    onAddVector,
    onAddVectorWithCoords,
    onDeleteVector,
    onUpdateVector,
    onUpdateVectorColor,
    onToggleVectorVisibility,
    vectorLocks,
    onToggleVectorLock,
    onAddMatrix,
    onDeleteMatrix,
    onUpdateMatrix,
    onToggleMatrixActive,
    onAddOperation,
    onScalarMultiply,
    onClearResult,
    onMatrixTransform,
    onPromoteToVector,
    vectors3D,
    matrices3D,
    activeMatrixId3D,
    hoveredVectorId3D,
    computedResults3D,
    numericResults3D,
    onAddVector3D,
    onAddVectorWithCoords3D,
    onDeleteVector3D,
    onUpdateVector3D,
    onUpdateVectorColor3D,
    onToggleVectorVisibility3D,

    onAddMatrix3D,
    onDeleteMatrix3D,
    onUpdateMatrix3D,
    onToggleMatrixActive3D,
    onAddOperation3D,
    onScalarMultiply3D,
    onClearResult3D,
    onMatrixTransform3D,
    onPromoteToVector3D,
    visualizerStates,
    onToggleVisualizer,
    visualizerArgs,
    setVisualizerArgs,
    complexMapping,
    setComplexMapping,
  } = props;

  const is3D = renderMode === '3d';

  const handleToggleExpand = (id: string) => {
    setCollapsedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setCollapsedCardIds(new Set());
  };

  const handleCollapseAll = () => {
    const activeIds =
      activeTab === 'vectors'
        ? is3D
          ? vectors3D.map((v) => v.id)
          : vectors.map((v) => v.id)
        : is3D
          ? matrices3D.map((m) => m.id)
          : matrices.map((m) => m.id);
    setCollapsedCardIds((prev) => {
      const next = new Set(prev);
      activeIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const isAllExpanded = collapsedCardIds.size === 0;

  // Wrap toggle to show warning for high-performance visualizers in 3D

  // Geometric properties group
  const geometricItems = [
    { id: 'transformedGrid', label: 'Transformed Grid' },
    { id: 'eigenvectors', label: 'Eigenvectors' },
    { id: 'basisVectors', label: 'Basis Vectors' },
    { id: 'determinant', label: 'Determinant Volume' },
    { id: 'spanShading', label: 'Span Shading' },
    { id: 'kernelImage', label: 'Kernel & Image' },
  ];

  // Advanced operations group
  const advancedItems = [
    { id: 'svd', label: 'SVD Decomposition' },
    { id: 'gramSchmidt', label: 'Gram-Schmidt' },
    { id: 'leastSquares', label: 'Least Squares' },
    { id: 'projectionSnapper', label: 'Projection Snapper' },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tab bar (Segmented Control) */}
      <div className="flex border-b flex-shrink-0 p-2" style={{ borderColor: theme.sidebarBorder }}>
        <div
          className="flex w-full rounded-lg p-1 shadow-inner"
          style={{ backgroundColor: theme.controlBg + 'aa' }}
        >
          {(['vectors', 'matrices'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="flex-1 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-all duration-300 rounded-md"
              style={{
                color: activeTab === tab ? theme.textPrimary : theme.textMuted,
                backgroundColor: activeTab === tab ? theme.cardBg : 'transparent',
                boxShadow: activeTab === tab ? '0 2px 4px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable content area - fills remaining space */}
      <div className="flex-1 overflow-y-auto min-h-0 pb-2">
        {/* Row containing toggle and add button */}
        <div className="p-3 pb-2 flex items-center gap-2">
          {/* Minimalist toggle button */}
          <button
            onClick={isAllExpanded ? handleCollapseAll : handleExpandAll}
            className="flex items-center justify-center rounded-lg transition-all duration-300 shadow-sm active:scale-[0.95] flex-shrink-0"
            style={{
              backgroundColor: theme.controlBg + 'aa',
              color: theme.textPrimary,
              border: `1px solid ${theme.sidebarBorder}`,
              width: '32px',
              height: '32px',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = theme.controlHoverBg;
              e.currentTarget.style.boxShadow = `0 0 10px ${theme.accentHighlight}40`;
              e.currentTarget.style.borderColor = theme.accentHighlight + '80';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = theme.controlBg + 'aa';
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.borderColor = theme.sidebarBorder;
            }}
            title={isAllExpanded ? 'Collapse All' : 'Expand All'}
          >
            {isAllExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>

          {/* Add button */}
          <button
            onClick={
              activeTab === 'vectors'
                ? is3D
                  ? onAddVector3D
                  : onAddVector
                : is3D
                  ? onAddMatrix3D
                  : onAddMatrix
            }
            className="flex-1 py-2 rounded-lg text-xs font-bold transition-all duration-300 shadow-sm active:scale-[0.98]"
            style={{
              backgroundColor: theme.controlBg + 'aa',
              color: theme.textPrimary,
              border: `1px solid ${theme.sidebarBorder}`,
              height: '32px',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = theme.controlHoverBg;
              e.currentTarget.style.boxShadow = `0 0 10px ${theme.accentHighlight}40`;
              e.currentTarget.style.borderColor = theme.accentHighlight + '80';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = theme.controlBg + 'aa';
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.borderColor = theme.sidebarBorder;
            }}
          >
            + Add {activeTab === 'vectors' ? 'Vector' : 'Matrix'} {is3D && '(3D)'}
          </button>
        </div>

        {/* Card list */}
        <div className="px-3 pb-2 flex flex-col gap-2">
          {activeTab === 'vectors' &&
            !is3D &&
            vectors.map((v) => (
              <VectorCard
                key={v.id}
                vector={v}
                onDelete={onDeleteVector}
                onUpdate={onUpdateVector}
                onUpdateColor={onUpdateVectorColor}
                onToggleVisibility={onToggleVectorVisibility}
                isHovered={hoveredVectorId === v.id}
                locks={vectorLocks[v.id] ?? new Set()}
                onToggleLock={(prop) => onToggleVectorLock(v.id, prop)}
                isExpanded={!collapsedCardIds.has(v.id)}
                onToggleExpand={() => handleToggleExpand(v.id)}
              />
            ))}

          {activeTab === 'matrices' &&
            !is3D &&
            matrices.map((m) => (
              <MatrixCard
                key={m.id}
                matrix={m}
                onDelete={onDeleteMatrix}
                onUpdate={onUpdateMatrix}
                isActive={activeMatrixId === m.id}
                onToggleActive={onToggleMatrixActive}
                onAddVectorWithCoords={onAddVectorWithCoords}
                isExpanded={!collapsedCardIds.has(m.id)}
                onToggleExpand={() => handleToggleExpand(m.id)}
              />
            ))}

          {activeTab === 'vectors' &&
            is3D &&
            vectors3D.map((v) => (
              <VectorCard3D
                key={v.id}
                vector={v}
                onDelete={onDeleteVector3D}
                onUpdate={onUpdateVector3D}
                onUpdateColor={onUpdateVectorColor3D}
                onToggleVisibility={onToggleVectorVisibility3D}
                isHovered={hoveredVectorId3D === v.id}
                isExpanded={!collapsedCardIds.has(v.id)}
                onToggleExpand={() => handleToggleExpand(v.id)}
              />
            ))}

          {activeTab === 'matrices' &&
            is3D &&
            matrices3D.map((m) => (
              <MatrixCard3D
                key={m.id}
                matrix={m}
                onDelete={onDeleteMatrix3D}
                onUpdate={onUpdateMatrix3D}
                isActive={activeMatrixId3D === m.id}
                onToggleActive={onToggleMatrixActive3D}
                onAddVectorWithCoords3D={onAddVectorWithCoords3D}
                isExpanded={!collapsedCardIds.has(m.id)}
                onToggleExpand={() => handleToggleExpand(m.id)}
              />
            ))}
        </div>

        {/* Complex Plane Conformal Mappings (2D only) — mobile drawer */}
        {!is3D && (
          <div className="px-3 pt-2 lg:hidden">
            <div
              className="rounded-xl overflow-hidden mb-4"
              style={{
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.sidebarBorder}`,
              }}
            >
              <div
                className="flex items-center gap-2 px-4 py-3 border-b"
                style={{
                  backgroundColor: theme.controlBg,
                  borderColor: theme.sidebarBorder,
                }}
              >
                <Network size={16} style={{ color: theme.accentHighlight }} />
                <h3
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: theme.textPrimary }}
                >
                  Conformal Mapping
                </h3>
              </div>
              <div className="p-3">
                <ComplexConformalPresets
                  complexMapping={complexMapping}
                  setComplexMapping={setComplexMapping}
                />
              </div>
            </div>
          </div>
        )}

        {/* Operations panel — always visible */}
        <OperationsPanel
          vectors={is3D ? vectors3D : (vectors as any)}
          matrices={is3D ? matrices3D : (matrices as any)}
          computedResults={is3D ? computedResults3D : (computedResults as any)}
          numericResults={is3D ? numericResults3D : numericResults}
          onAddOperation={is3D ? onAddOperation3D : onAddOperation}
          onScalarMultiply={is3D ? onScalarMultiply3D : onScalarMultiply}
          onClearResult={is3D ? onClearResult3D : onClearResult}
          onMatrixTransform={is3D ? onMatrixTransform3D : onMatrixTransform}
          onPromoteToVector={is3D ? (onPromoteToVector3D as any) : onPromoteToVector}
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
              const showsWarning = is3D && needsPerformanceWarning(id, true);
              return (
                <div key={id}>
                  <div
                    role="checkbox"
                    aria-checked={isActive}
                    tabIndex={0}
                    onClick={() => onToggleVisualizer(id)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        onToggleVisualizer(id);
                      }
                    }}
                    className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors mb-1"
                    style={{ backgroundColor: isActive ? theme.controlBg + '40' : 'transparent' }}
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
                      className="text-xs flex items-center"
                      style={{ color: isActive ? theme.textPrimary : theme.textSecondary }}
                    >
                      {isActive ? (
                        <Eye size={12} className="inline mr-1" />
                      ) : (
                        <EyeOff size={12} className="inline mr-1 opacity-50" />
                      )}
                      <span>{label}</span>
                      {showsWarning && (
                        <span
                          title="may cause perfomance issues"
                          className="ml-1.5 flex items-center"
                        >
                          <AlertTriangle size={12} color="#FF5F1F" />
                        </span>
                      )}
                    </span>
                  </div>
                  {isActive && ['spanShading'].includes(id) && (
                    <VisualizerArgsEditor
                      visualizerId={id}
                      vectors={is3D ? vectors3D : (vectors as any)}
                      visualizerArgs={visualizerArgs}
                      setVisualizerArgs={setVisualizerArgs}
                      theme={theme}
                    />
                  )}
                </div>
              );
            })}
          </VisibilitySection>

          {/* Group B: Advanced Operations */}
          <VisibilitySection title="Advanced Operations" defaultOpen={false}>
            {advancedItems.map(({ id, label }) => {
              const isActive = !!visualizerStates[id];
              const showsWarning = is3D && needsPerformanceWarning(id, true);
              return (
                <div key={id}>
                  <div
                    role="checkbox"
                    aria-checked={isActive}
                    tabIndex={0}
                    onClick={() => onToggleVisualizer(id)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        onToggleVisualizer(id);
                      }
                    }}
                    className="flex items-center gap-2 cursor-pointer select-none rounded px-2 py-1.5 transition-colors mb-1"
                    style={{ backgroundColor: isActive ? theme.controlBg + '40' : 'transparent' }}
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
                      className="text-xs flex items-center"
                      style={{ color: isActive ? theme.textPrimary : theme.textSecondary }}
                    >
                      {isActive ? (
                        <Eye size={12} className="inline mr-1" />
                      ) : (
                        <EyeOff size={12} className="inline mr-1 opacity-50" />
                      )}
                      <span>{label}</span>
                      {showsWarning && (
                        <span
                          title="may cause perfomance issues"
                          className="ml-1.5 flex items-center"
                        >
                          <AlertTriangle size={12} color="#FF5F1F" />
                        </span>
                      )}
                    </span>
                  </div>
                  {isActive &&
                    ['gramSchmidt', 'projectionSnapper', 'leastSquares'].includes(id) && (
                      <VisualizerArgsEditor
                        visualizerId={id}
                        vectors={is3D ? vectors3D : (vectors as any)}
                        visualizerArgs={visualizerArgs}
                        setVisualizerArgs={setVisualizerArgs}
                        theme={theme}
                      />
                    )}
                </div>
              );
            })}
          </VisibilitySection>
        </div>
      </div>
    </div>
  );
}

export const Sidebar = React.memo(function Sidebar({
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
  onAddVectorWithCoords,
  onDeleteVector,
  onUpdateVector,
  onUpdateVectorColor,
  onToggleVectorVisibility,
  vectorLocks,
  onToggleVectorLock,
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
  onAddVectorWithCoords3D,
  onDeleteVector3D,
  onUpdateVector3D,
  onUpdateVectorColor3D,
  onToggleVectorVisibility3D,

  onAddMatrix3D,
  onDeleteMatrix3D,
  onUpdateMatrix3D,
  onToggleMatrixActive3D,
  onAddOperation3D,
  onScalarMultiply3D,
  onClearResult3D,
  onMatrixTransform3D,
  onPromoteToVector,
  onPromoteToVector3D,
  // Visibility
  visualizerStates,
  onToggleVisualizer,
  visualizerArgs,
  setVisualizerArgs,
  complexMapping,
  setComplexMapping,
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

  // Conformal mapping side panel state
  const [conformalOpen, setConformalOpen] = useState(false);
  const conformalRef = useRef<HTMLDivElement>(null);

  // Close conformal panel on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        conformalOpen &&
        conformalRef.current &&
        !conformalRef.current.contains(e.target as Node)
      ) {
        setConformalOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [conformalOpen]);

  const allProps = {
    renderMode,
    onToggleRenderMode,
    sidebarOpen,
    onSidebarClose,
    vectors,
    matrices,
    activeMatrixId,
    hoveredVectorId,
    computedResults,
    numericResults,
    viewport,
    onAddVector,
    onAddVectorWithCoords,
    onDeleteVector,
    onUpdateVector,
    onUpdateVectorColor,
    onToggleVectorVisibility,
    vectorLocks,
    onToggleVectorLock,
    onAddMatrix,
    onDeleteMatrix,
    onUpdateMatrix,
    onToggleMatrixActive,
    onAddOperation,
    onScalarMultiply,
    onClearResult,
    onMatrixTransform,
    onPromoteToVector,
    vectors3D,
    matrices3D,
    activeMatrixId3D,
    hoveredVectorId3D,
    computedResults3D,
    numericResults3D,
    onAddVector3D,
    onAddVectorWithCoords3D,
    onDeleteVector3D,
    onUpdateVector3D,
    onUpdateVectorColor3D,
    onToggleVectorVisibility3D,
    onAddMatrix3D,
    onDeleteMatrix3D,
    onUpdateMatrix3D,
    onToggleMatrixActive3D,
    onAddOperation3D,
    onScalarMultiply3D,
    onClearResult3D,
    onMatrixTransform3D,
    onPromoteToVector3D,
    visualizerStates,
    onToggleVisualizer,
    visualizerArgs,
    setVisualizerArgs,
    complexMapping,
    setComplexMapping,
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col h-full pt-14 transition-transform duration-300 ease-in-out lg:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          width: '280px',
          flexShrink: 0,
          backgroundColor: theme.sidebarBg,
          borderRight: `1px solid ${theme.sidebarBorder}`,
        }}
      >
        <SidebarContent {...allProps} />
      </div>

      {/* Desktop sidebar — always visible on ≥lg */}
      <div className="hidden lg:flex flex-shrink-0 relative h-full" style={{ width: '280px' }}>
        <div
          className="flex flex-col overflow-hidden pt-14 h-full w-full transition-colors duration-300"
          style={{
            width: '280px',
            minWidth: '280px',
            backgroundColor: theme.sidebarBg,
            borderRight: `1px solid ${theme.sidebarBorder}`,
          }}
        >
          <SidebarContent {...allProps} />
        </div>

        {/* Conformal Mapping side panel — desktop icon attached to sidebar top-right */}
        {renderMode !== '3d' && (
          <div ref={conformalRef} className="absolute top-[72px] z-50" style={{ right: '-28px' }}>
            {/* Trigger tab */}
            <button
              onClick={() => setConformalOpen((prev) => !prev)}
              className="flex items-center justify-center w-7 h-9 rounded-r-md border cursor-pointer transition-all duration-200"
              style={{
                backgroundColor: conformalOpen ? theme.controlBg : theme.sidebarBg,
                borderColor: theme.sidebarBorder,
                boxShadow: conformalOpen
                  ? `0 0 8px ${theme.accentHighlight}40`
                  : '2px 2px 6px rgba(0,0,0,0.3)',
              }}
              onMouseEnter={(e) => {
                if (!conformalOpen) {
                  e.currentTarget.style.backgroundColor = theme.controlBg;
                }
              }}
              onMouseLeave={(e) => {
                if (!conformalOpen) {
                  e.currentTarget.style.backgroundColor = theme.sidebarBg;
                }
              }}
              title="Conformal Mapping"
            >
              <Network size={14} style={{ color: theme.accentHighlight }} />
            </button>

            {/* Floating panel — aligned with trigger top */}
            {conformalOpen && (
              <div className="absolute left-full top-0 ml-2 w-52">
                <div
                  className="rounded-xl overflow-hidden"
                  style={{
                    backgroundColor: theme.cardBg,
                    border: `1px solid ${theme.sidebarBorder}`,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  }}
                >
                  <div
                    className="flex items-center justify-between px-3 py-2 border-b"
                    style={{
                      backgroundColor: theme.controlBg,
                      borderColor: theme.sidebarBorder,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Network size={14} style={{ color: theme.accentHighlight }} />
                      <span
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: theme.textPrimary }}
                      >
                        Conformal
                      </span>
                    </div>
                    <button
                      onClick={() => setConformalOpen(false)}
                      className="p-0.5 rounded transition-colors"
                      style={{ color: theme.textMuted }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = theme.controlHoverBg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <div className="p-3">
                    <ComplexConformalPresets
                      complexMapping={complexMapping}
                      setComplexMapping={setComplexMapping}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
});
