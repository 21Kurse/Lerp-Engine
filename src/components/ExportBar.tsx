import React from 'react';
import { Camera, Code, BookOpen, Link as LinkIcon } from 'lucide-react';
import { useTheme } from '../lib/ThemeContext';
import { ExportMedia } from '../features/persistence/ExportMedia';
import { ExportLatex } from '../features/persistence/ExportLatex';
import { ExportCode } from '../features/persistence/ExportCode';
import { ShareUrl } from '../features/persistence/ShareUrl';
import type { Vector2D, Matrix2x2, Vector3D, Matrix3x3, RenderMode } from '../types';

interface ExportBarProps {
  vectors: Vector2D[];
  matrices: Matrix2x2[];
  vectors3D?: Vector3D[];
  matrices3D?: Matrix3x3[];
  renderMode: RenderMode;
}

export function ExportBar({
  vectors,
  matrices,
  vectors3D,
  matrices3D,
  renderMode,
}: ExportBarProps) {
  const { theme } = useTheme();
  const is3D = renderMode === '3d';

  const handleExportImage = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const exporter = new ExportMedia();
    const result = exporter.exportToPng(canvas);
    exporter.download(result, 'linear-algebra-visualization.png');
  };

  const mapMatrices = (mats: Matrix2x2[]) =>
    mats.map((m) => ({
      id: m.id,
      name: m.name,
      m00: m.a,
      m01: m.b,
      m02: 0,
      m10: m.c,
      m11: m.d,
      m12: 0,
      m20: 0,
      m21: 0,
      m22: 1,
      color: m.color,
    }));

  const handleExportLatex = () => {
    const exporter = new ExportLatex();
    const result = exporter.exportAll({
      vectors: is3D ? ((vectors3D ?? []) as any) : (vectors as any),
      matrices: is3D ? (matrices3D ?? []) : (mapMatrices(matrices) as any),
    });

    const blob = new Blob([exporter.toDocument(result)], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'vectors.tex';
    link.click();
  };

  const handleExportCode = () => {
    const exporter = new ExportCode();
    const result = exporter.exportAll({
      vectors: is3D ? ((vectors3D ?? []) as any) : (vectors as any),
      matrices: is3D ? (matrices3D ?? []) : (mapMatrices(matrices) as any),
    });
    const blob = new Blob([result.code], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'vectors.py';
    link.click();
  };

  const handleShareUrl = () => {
    const share = new ShareUrl();
    const url = share.generateUrl({
      vectors: is3D ? ((vectors3D ?? []) as any) : (vectors as any),
      matrices: is3D ? (matrices3D ?? []) : (mapMatrices(matrices) as any),
      settings: {
        showGrid: true,
        showAxes: true,
        showVectors: true,
        showMatrices: true,
        gridColor: '#374151',
        axesColor: '#6b7280',
        renderMode,
      },
    });
    navigator.clipboard
      .writeText(url.url)
      .then(() => {
        alert('Share URL copied to clipboard!');
      })
      .catch(() => {
        alert('Failed to copy to clipboard.');
      });
  };

  return (
    <div
      className="absolute top-16 right-4 z-20 flex items-center gap-1.5 p-1.5 rounded-lg backdrop-blur-md shadow-lg"
      style={{
        backgroundColor: theme.sidebarBg + 'e6',
        border: `1px solid ${theme.sidebarBorder}`,
      }}
    >
      <button
        onClick={handleExportImage}
        className="p-1.5 rounded hover:bg-white/10 transition-colors"
        title="Export Image (PNG)"
        style={{ color: theme.textPrimary }}
      >
        <Camera size={18} />
      </button>
      <button
        onClick={handleExportLatex}
        className="p-1.5 rounded hover:bg-white/10 transition-colors"
        title="Export LaTeX"
        style={{ color: theme.textPrimary }}
      >
        <BookOpen size={18} />
      </button>
      <button
        onClick={handleExportCode}
        className="p-1.5 rounded hover:bg-white/10 transition-colors"
        title="Export Python Code"
        style={{ color: theme.textPrimary }}
      >
        <Code size={18} />
      </button>
      <div className="w-px h-5 my-auto bg-white/20" />
      <button
        onClick={handleShareUrl}
        className="p-1.5 rounded hover:bg-white/10 transition-colors"
        title="Copy Share URL"
        style={{ color: theme.textPrimary }}
      >
        <LinkIcon size={18} />
      </button>
    </div>
  );
}
